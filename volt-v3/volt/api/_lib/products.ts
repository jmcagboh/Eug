/* eslint-disable @typescript-eslint/no-explicit-any */

export type ProductInput = {
  slug?: string
  name?: string
  color?: string
  price?: number | null
  capacity?: string | null
  power?: string | null
  cables?: string | null
  active?: boolean
  sortOrder?: number
  photos?: string[]
}

export function mapProduct(row: any) {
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

const SELECT_WITH_PHOTOS = `
  select
    p.id, p.slug, p.name, p.color, p.price, p.capacity, p.power, p.cables,
    p.active, p.sort_order, p.created_at, p.updated_at,
    coalesce(
      (select json_agg(url order by sort_order asc, created_at asc)
         from product_photos pp
        where pp.product_id = p.id),
      '[]'::json
    ) as photos
  from products p
`

export async function listProducts(sql: any, includeAll = false) {
  const text =
    SELECT_WITH_PHOTOS +
    (includeAll ? ' where 1=1' : ' where p.active = true') +
    ' order by p.sort_order asc, p.created_at asc'
  const rows = await sql.query(text)
  return rows.map(mapProduct)
}

export async function getProduct(sql: any, id: string) {
  const rows = await sql.query(SELECT_WITH_PHOTOS + ' where p.id = $1::uuid', [id])
  return rows[0] ? mapProduct(rows[0]) : null
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 60)
}

export async function ensureUniqueSlug(sql: any, base: string, ignoreId?: string): Promise<string> {
  let slug = base || 'produit'
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const rows = ignoreId
      ? await sql`select 1 from products where slug = ${slug} and id <> ${ignoreId}::uuid limit 1`
      : await sql`select 1 from products where slug = ${slug} limit 1`
    if (rows.length === 0) return slug
    slug = `${base}-${Math.random().toString(36).slice(2, 6)}`
  }
  return `${base}-${Date.now().toString(36)}`
}

export function normalizeProductInput(input: ProductInput) {
  const name = String(input.name ?? '').trim()
  const color = String(input.color ?? '').trim()
  const capacity = input.capacity ? String(input.capacity).trim() : null
  const power = input.power ? String(input.power).trim() : null
  const cables = input.cables ? String(input.cables).trim() : null
  const price =
    input.price === null || input.price === undefined || Number.isNaN(Number(input.price))
      ? null
      : Math.max(0, Math.round(Number(input.price)))
  const photos = Array.isArray(input.photos)
    ? input.photos.map((p) => String(p).trim()).filter(Boolean)
    : []
  return {
    name,
    color,
    price,
    capacity: capacity || null,
    power: power || null,
    cables: cables || null,
    active: input.active !== false,
    sortOrder: Number.isFinite(Number(input.sortOrder)) ? Number(input.sortOrder) : 0,
    photos,
  }
}

export async function replacePhotos(sql: any, productId: string, photos: string[]) {
  await sql`delete from product_photos where product_id = ${productId}::uuid`
  for (let index = 0; index < photos.length; index += 1) {
    await sql`
      insert into product_photos (product_id, url, sort_order)
      values (${productId}::uuid, ${photos[index]}, ${index})
    `
  }
}
