/* eslint-disable @typescript-eslint/no-explicit-any */
// ═══════════════════════════════════════════════════════════════════════
//  API Volt — fonction unique (catch-all /api/*)
//  Routeur interne : auth, produits, photos, commandes, réglages.
//  Tout le code serveur est regroupé ici pour ne créer qu'UNE seule
//  fonction serverless (compatible avec les limites du plan Hobby).
// ═══════════════════════════════════════════════════════════════════════
import crypto from 'node:crypto'
import type { VercelRequest, VercelResponse } from '@vercel/node'

// ─────────────────────────── Erreur HTTP ───────────────────────────
class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

// ─────────────────────────── Base Neon (chargement paresseux) ───────────────────────────
let sqlClient: any = null
let neonInitError: string | null = null

async function getSql(): Promise<any> {
  const connectionString = process.env.DATABASE_URL || ''
  if (!connectionString) {
    throw new HttpError(
      503,
      'Base de données non configurée : ajoute DATABASE_URL (Neon) dans Vercel → Settings → Environment Variables.'
    )
  }
  if (sqlClient) return sqlClient
  try {
    const { neon } = await import('@neondatabase/serverless')
    sqlClient = neon(connectionString)
    return sqlClient
  } catch (error) {
    neonInitError = error instanceof Error ? error.message : String(error)
    throw new HttpError(503, `Connexion Neon impossible : ${neonInitError}`)
  }
}

// ─────────────────────────── Mots de passe ───────────────────────────
const PBKDF2_ITERATIONS = 120_000
const KEY_LENGTH = 32

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16)
  const hash = crypto.pbkdf2Sync(password, salt, PBKDF2_ITERATIONS, KEY_LENGTH, 'sha256')
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt.toString('hex')}$${hash.toString('hex')}`
}

function verifyPassword(password: string, stored: string): boolean {
  try {
    const [scheme, iterations, saltHex, hashHex] = String(stored).split('$')
    if (scheme !== 'pbkdf2' || !saltHex || !hashHex) return false
    const salt = Buffer.from(saltHex, 'hex')
    const expected = Buffer.from(hashHex, 'hex')
    const actual = crypto.pbkdf2Sync(password, salt, Number(iterations), KEY_LENGTH, 'sha256')
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected)
  } catch {
    return false
  }
}

// ─────────────────────────── Jetons de session ───────────────────────────
const COOKIE_NAME = 'volt_admin'
const TOKEN_TTL = 7 * 24 * 60 * 60

function getSecret(): string {
  const secret = process.env.AUTH_SECRET
  if (!secret || secret.length < 16) {
    throw new HttpError(500, 'AUTH_SECRET manquant ou trop court (minimum 16 caractères).')
  }
  return secret
}

function b64url(input: Buffer | string): string {
  return Buffer.from(input).toString('base64url')
}

function signToken(payload: Record<string, unknown>): string {
  const header = b64url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }))
  const body = b64url(
    JSON.stringify({
      ...payload,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + TOKEN_TTL,
    })
  )
  const data = `${header}.${body}`
  const signature = crypto.createHmac('sha256', getSecret()).update(data).digest('base64url')
  return `${data}.${signature}`
}

function verifyToken(token: string): { sub: string; email: string } | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const [header, payload, signature] = parts
    const data = `${header}.${payload}`
    const expected = crypto.createHmac('sha256', getSecret()).update(data).digest('base64url')
    const a = Buffer.from(signature)
    const b = Buffer.from(expected)
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null
    return { sub: decoded.sub, email: decoded.email }
  } catch {
    return null
  }
}

function getToken(req: VercelRequest): string | null {
  const cookieHeader = req.headers.cookie
  if (cookieHeader) {
    for (const part of cookieHeader.split(';')) {
      const i = part.indexOf('=')
      if (i === -1) continue
      if (part.slice(0, i).trim() === COOKIE_NAME) {
        return decodeURIComponent(part.slice(i + 1).trim())
      }
    }
  }
  const auth = req.headers.authorization
  if (auth?.startsWith('Bearer ')) return auth.slice(7).trim()
  return null
}

function requireAdmin(req: VercelRequest): { sub: string; email: string } {
  const session = verifyToken(getToken(req) ?? '')
  if (!session) throw new HttpError(401, 'Session administrateur invalide ou expirée.')
  return session
}

function setAuthCookie(res: VercelResponse, token: string) {
  const secure = process.env.VERCEL_ENV === 'production' ? '; Secure' : ''
  res.setHeader(
    'Set-Cookie',
    `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${TOKEN_TTL}; SameSite=Lax${secure}`
  )
}

function clearAuthCookie(res: VercelResponse) {
  const secure = process.env.VERCEL_ENV === 'production' ? '; Secure' : ''
  res.setHeader('Set-Cookie', `${COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax${secure}`)
}

// ─────────────────────────── Helpers HTTP ───────────────────────────
function readBody(req: VercelRequest): any {
  let body = (req as any).body
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body)
    } catch {
      body = {}
    }
  }
  return body ?? {}
}

function sendError(res: VercelResponse, error: unknown) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message })
  }
  console.error('[volt-api] erreur inattendue :', error)
  const message = error instanceof Error ? error.message : 'Erreur serveur'
  return res.status(500).json({ error: message })
}

// ─────────────────────────── Produits : mapping ───────────────────────────
const PRODUCT_SELECT = `
  select p.id, p.slug, p.name, p.color, p.price, p.capacity, p.power, p.cables,
         p.active, p.sort_order, p.created_at, p.updated_at,
         coalesce((select json_agg(url order by sort_order asc, created_at asc)
                     from product_photos pp where pp.product_id = p.id), '[]'::json) as photos
    from products p
`

function mapProduct(row: any) {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    color: row.color ?? '',
    price: row.price === null || row.price === undefined ? null : Number(row.price),
    capacity: row.capacity ?? null,
    power: row.power ?? null,
    cables: row.cables ?? null,
    active: row.active ?? true,
    sortOrder: row.sort_order ?? 0,
    photos: Array.isArray(row.photos) ? row.photos : [],
  }
}

async function listProducts(sql: any, includeAll: boolean) {
  const text =
    PRODUCT_SELECT +
    (includeAll ? ' where 1=1' : ' where p.active = true') +
    ' order by p.sort_order asc, p.created_at asc'
  return (await sql.query(text)).map(mapProduct)
}

async function getProduct(sql: any, id: string) {
  const rows = await sql.query(PRODUCT_SELECT + ' where p.id = $1::uuid', [id])
  return rows[0] ? mapProduct(rows[0]) : null
}

function slugify(value: string): string {
  return (
    value
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')
      .slice(0, 60) || 'produit'
  )
}

async function ensureUniqueSlug(sql: any, base: string, ignoreId?: string): Promise<string> {
  let slug = base
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const rows = ignoreId
      ? await sql.query('select 1 from products where slug = $1 and id <> $2::uuid limit 1', [slug, ignoreId])
      : await sql.query('select 1 from products where slug = $1 limit 1', [slug])
    if (rows.length === 0) return slug
    slug = `${base}-${Math.random().toString(36).slice(2, 6)}`
  }
  return `${base}-${Date.now().toString(36)}`
}

function normalizeProduct(input: any) {
  const name = String(input?.name ?? '').trim()
  const price =
    input?.price === null || input?.price === undefined || input?.price === '' || Number.isNaN(Number(input.price))
      ? null
      : Math.max(0, Math.round(Number(input.price)))
  return {
    name,
    color: String(input?.color ?? '').trim(),
    price,
    capacity: input?.capacity ? String(input.capacity).trim() : null,
    power: input?.power ? String(input.power).trim() : null,
    cables: input?.cables ? String(input.cables).trim() : null,
    active: input?.active !== false,
    sortOrder: Number.isFinite(Number(input?.sortOrder)) ? Number(input.sortOrder) : 0,
    photos: Array.isArray(input?.photos)
      ? input.photos.map((p: unknown) => String(p).trim()).filter(Boolean)
      : [],
  }
}

async function replacePhotos(sql: any, productId: string, photos: string[]) {
  await sql.query('delete from product_photos where product_id = $1::uuid', [productId])
  for (let i = 0; i < photos.length; i += 1) {
    await sql.query(
      'insert into product_photos (product_id, url, sort_order) values ($1::uuid, $2, $3)',
      [productId, photos[i], i]
    )
  }
}

const ORDER_STATUSES = ['nouvelle', 'confirmee', 'en_preparation', 'livree', 'annulee']

// ─────────────────────────── Routeur ───────────────────────────
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const url = new URL(req.url || '/api/volt', 'http://localhost')
  // Le rewrite vercel.json transmet le chemin REST d'origine via ?path=...
  let route = ''
  const pathParam = (req.query as any)?.path ?? url.searchParams.get('path')
  if (typeof pathParam === 'string' && pathParam) {
    route = pathParam
  } else if (Array.isArray(pathParam)) {
    route = pathParam.join('/')
  } else {
    const segs = url.pathname.split('/').filter(Boolean)
    if (segs[0] === 'api') segs.shift()
    if (segs[0] === 'volt') segs.shift()
    route = segs.join('/')
  }
  const parts = route.split('/').filter(Boolean)
  const method = req.method || 'GET'

  try {
    // ── Santé / sonde (sans base) ──
    if (route === 'health' && method === 'GET') {
      let db = false
      let dbError: string | null = null
      if (process.env.DATABASE_URL) {
        try {
          const sql = await getSql()
          await sql`select 1`
          db = true
        } catch (e) {
          dbError = e instanceof Error ? e.message : String(e)
        }
      }
      return res.status(200).json({
        ok: true,
        db,
        configured: Boolean(process.env.DATABASE_URL),
        initError: neonInitError,
        dbError,
        time: new Date().toISOString(),
      })
    }

    if (route === 'ping' && method === 'GET') {
      return res.status(200).json({ pong: true, node: process.version, region: process.env.VERCEL_REGION ?? null })
    }

    // ── Auth ──
    if (route === 'auth/setup' && method === 'GET') {
      const sql = await getSql()
      const rows = await sql`select count(*)::int as n from admin_users`
      return res.status(200).json({ needsSetup: Number(rows[0]?.n ?? 0) === 0 })
    }

    if (route === 'auth/setup' && method === 'POST') {
      const sql = await getSql()
      const countRows = await sql`select count(*)::int as n from admin_users`
      if (Number(countRows[0]?.n ?? 0) > 0) {
        throw new HttpError(403, 'Un compte administrateur existe déjà. Connecte-toi.')
      }
      const { email, password } = readBody(req)
      const cleanEmail = String(email ?? '').trim().toLowerCase()
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new HttpError(400, 'Email invalide.')
      if (!password || String(password).length < 8) throw new HttpError(400, 'Mot de passe : 8 caractères minimum.')
      const inserted = await sql.query(
        'insert into admin_users (email, password_hash) values ($1, $2) returning id, email',
        [cleanEmail, hashPassword(String(password))]
      )
      const user = inserted[0]
      setAuthCookie(res, signToken({ sub: user.id, email: user.email }))
      return res.status(201).json({ user: { id: user.id, email: user.email } })
    }

    if (route === 'auth/login' && method === 'POST') {
      const sql = await getSql()
      const { email, password } = readBody(req)
      const cleanEmail = String(email ?? '').trim().toLowerCase()
      if (!cleanEmail || !password) throw new HttpError(400, 'Email et mot de passe requis.')
      const rows = await sql.query(
        'select id, email, password_hash from admin_users where email = $1 limit 1',
        [cleanEmail]
      )
      const admin = rows[0]
      if (!admin || !verifyPassword(String(password), admin.password_hash)) {
        throw new HttpError(401, 'Email ou mot de passe incorrect.')
      }
      setAuthCookie(res, signToken({ sub: admin.id, email: admin.email }))
      return res.status(200).json({ user: { id: admin.id, email: admin.email } })
    }

    if (route === 'auth/logout' && method === 'POST') {
      clearAuthCookie(res)
      return res.status(200).json({ loggedOut: true })
    }

    if (route === 'auth/me' && method === 'GET') {
      const session = requireAdmin(req)
      return res.status(200).json({ user: { id: session.sub, email: session.email } })
    }

    // ── Produits ──
    if (route === 'products' && method === 'GET') {
      const wantsAll = url.searchParams.get('all') === '1' || url.searchParams.get('all') === 'true'
      if (wantsAll) requireAdmin(req)
      const sql = await getSql()
      return res.status(200).json(await listProducts(sql, wantsAll))
    }

    if (route === 'products' && method === 'POST') {
      requireAdmin(req)
      const sql = await getSql()
      const body = readBody(req)
      const input = normalizeProduct(body)
      if (!input.name) throw new HttpError(400, 'Le nom du produit est obligatoire.')
      const slug = await ensureUniqueSlug(sql, slugify(String(body.slug || input.name)))
      const inserted = await sql.query(
        `insert into products (slug, name, color, price, capacity, power, cables, active, sort_order)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
        [slug, input.name, input.color, input.price, input.capacity, input.power, input.cables, input.active, input.sortOrder]
      )
      const productId = inserted[0].id
      await replacePhotos(sql, productId, input.photos)
      const created = await getProduct(sql, productId)
      return res.status(201).json(created)
    }

    if (parts[0] === 'products' && parts[1] && !parts[2]) {
      const id = parts[1]

      if (method === 'GET') {
        const sql = await getSql()
        const product = await getProduct(sql, id)
        if (!product) throw new HttpError(404, 'Produit introuvable.')
        return res.status(200).json(product)
      }

      requireAdmin(req)
      const sql = await getSql()
      const existing = await getProduct(sql, id)
      if (!existing) throw new HttpError(404, 'Produit introuvable.')

      if (method === 'DELETE') {
        await sql.query('delete from products where id = $1::uuid', [id])
        return res.status(200).json({ deleted: true, id })
      }

      if (method === 'PUT' || method === 'PATCH') {
        const raw = readBody(req)
        const merged =
          method === 'PATCH'
            ? {
                slug: existing.slug, name: existing.name, color: existing.color, price: existing.price,
                capacity: existing.capacity, power: existing.power, cables: existing.cables,
                active: existing.active, sortOrder: existing.sortOrder, photos: existing.photos, ...raw,
              }
            : raw
        const input = normalizeProduct(merged)
        if (!input.name) throw new HttpError(400, 'Le nom du produit est obligatoire.')
        const slug = await ensureUniqueSlug(sql, slugify(String(merged.slug || input.name)), id)
        await sql.query(
          `update products set slug=$2, name=$3, color=$4, price=$5, capacity=$6, power=$7,
             cables=$8, active=$9, sort_order=$10, updated_at=now() where id=$1::uuid`,
          [id, slug, input.name, input.color, input.price, input.capacity, input.power, input.cables, input.active, input.sortOrder]
        )
        if (Array.isArray(merged.photos)) await replacePhotos(sql, id, input.photos)
        return res.status(200).json(await getProduct(sql, id))
      }
    }

    // ── Réglages ──
    if (route === 'settings' && method === 'GET') {
      const sql = await getSql()
      const rows = await sql`select whatsapp_number, currency from settings where id = 1`
      const row = rows[0]
      return res.status(200).json({
        whatsappNumber: row?.whatsapp_number ?? '22898606917',
        currency: row?.currency ?? 'FCFA',
      })
    }

    if (route === 'settings' && method === 'PUT') {
      requireAdmin(req)
      const sql = await getSql()
      const { whatsappNumber, currency } = readBody(req)
      const cleanNumber = String(whatsappNumber ?? '').replace(/[^\d]/g, '')
      const cleanCurrency = String(currency ?? 'FCFA').trim().slice(0, 8) || 'FCFA'
      if (cleanNumber.length < 8) throw new HttpError(400, 'Numéro WhatsApp invalide (indicatif pays inclus, chiffres uniquement).')
      await sql.query(
        `insert into settings (id, whatsapp_number, currency, updated_at) values (1,$1,$2,now())
         on conflict (id) do update set whatsapp_number=excluded.whatsapp_number,
           currency=excluded.currency, updated_at=now()`,
        [cleanNumber, cleanCurrency]
      )
      return res.status(200).json({ whatsappNumber: cleanNumber, currency: cleanCurrency })
    }

    // ── Commandes ──
    if (route === 'orders' && method === 'GET') {
      requireAdmin(req)
      const sql = await getSql()
      const rows = await sql`
        select id, code, items, total, customer_name, customer_phone, customer_address,
               message, status, created_at from orders order by created_at desc limit 300`
      return res.status(200).json(rows)
    }

    if (route === 'orders' && method === 'POST') {
      const sql = await getSql()
      const payload = readBody(req)
      const items = Array.isArray(payload.items) ? payload.items : []
      if (items.length === 0) throw new HttpError(400, 'Aucun article dans la commande.')
      const cleanItems = items
        .map((item: any) => ({
          productId: item.productId ? String(item.productId) : null,
          name: String(item.name ?? '').slice(0, 160),
          color: item.color ? String(item.color).slice(0, 80) : null,
          qty: Math.max(1, Math.min(99, Math.round(Number(item.qty) || 1))),
          unitPrice:
            item.unitPrice === null || item.unitPrice === undefined || Number.isNaN(Number(item.unitPrice))
              ? null
              : Math.max(0, Math.round(Number(item.unitPrice))),
        }))
        .filter((item: any) => item.name)
      if (cleanItems.length === 0) throw new HttpError(400, 'Articles invalides.')
      const total =
        payload.total === null || payload.total === undefined || Number.isNaN(Number(payload.total))
          ? null
          : Math.max(0, Math.round(Number(payload.total)))
      const result = await sql.query(
        `insert into orders (code, items, total, customer_name, customer_phone, customer_address, message)
         values ('V-' || lpad(nextval('order_code_seq')::text, 4, '0'), $1::jsonb, $2, $3, $4, $5, $6)
         returning id, code, status, created_at`,
        [
          JSON.stringify(cleanItems), total,
          payload.customerName ? String(payload.customerName).slice(0, 120) : null,
          payload.customerPhone ? String(payload.customerPhone).slice(0, 40) : null,
          payload.customerAddress ? String(payload.customerAddress).slice(0, 240) : null,
          payload.message ? String(payload.message).slice(0, 2000) : null,
        ]
      )
      return res.status(201).json(result[0])
    }

    if (parts[0] === 'orders' && parts[1] && !parts[2] && (method === 'PATCH' || method === 'PUT')) {
      requireAdmin(req)
      const sql = await getSql()
      const { status } = readBody(req)
      if (!ORDER_STATUSES.includes(status)) {
        throw new HttpError(400, `Statut invalide. Autorisés : ${ORDER_STATUSES.join(', ')}`)
      }
      const rows = await sql.query(
        'update orders set status = $2 where id = $1::uuid returning id, code, status',
        [parts[1], status]
      )
      if (rows.length === 0) throw new HttpError(404, 'Commande introuvable.')
      return res.status(200).json(rows[0])
    }

    // ── Upload d'image (admin) ──
    if (route === 'upload' && method === 'POST') {
      requireAdmin(req)
      const sql = await getSql()
      const { contentType, dataBase64 } = readBody(req)
      if (!dataBase64 || typeof dataBase64 !== 'string') throw new HttpError(400, 'Image manquante.')
      if (dataBase64.length > 7_000_000) throw new HttpError(413, 'Image trop volumineuse après compression.')
      const type = /^image\/(jpeg|jpg|png|webp|gif)$/i.test(contentType ?? '')
        ? String(contentType).toLowerCase().replace('jpg', 'jpeg')
        : 'image/jpeg'
      let buffer: Buffer
      try {
        buffer = Buffer.from(dataBase64, 'base64')
      } catch {
        throw new HttpError(400, 'Données image illisibles.')
      }
      if (buffer.length < 64) throw new HttpError(400, 'Image vide ou invalide.')
      const inserted = await sql.query(
        'insert into images (content_type, data_base64, size_bytes) values ($1, $2, $3) returning id',
        [type, dataBase64, buffer.length]
      )
      return res.status(201).json({ id: inserted[0].id, url: `/api/images/${inserted[0].id}` })
    }

    // ── Diffusion d'une image uploadée (public) ──
    if (parts[0] === 'images' && parts[1] && method === 'GET') {
      const sql = await getSql()
      const rows = await sql.query(
        'select content_type, data_base64 from images where id = $1::uuid limit 1',
        [parts[1]]
      )
      const image = rows[0]
      if (!image) {
        res.status(404)
        return res.end('Image introuvable')
      }
      const buffer = Buffer.from(String(image.data_base64), 'base64')
      res.setHeader('Content-Type', image.content_type || 'image/jpeg')
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable')
      res.setHeader('Content-Length', buffer.length)
      return res.status(200).send(buffer)
    }

    return res.status(404).json({ error: `Route API introuvable : ${method} /api/${route}` })
  } catch (error) {
    return sendError(res, error)
  }
}
