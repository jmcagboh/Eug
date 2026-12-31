import type { VercelRequest, VercelResponse } from '@vercel/node'
import { HttpError } from './db'

export function ok(res: VercelResponse, data: unknown, status = 200) {
  return res.status(status).json(data)
}

export function fail(res: VercelResponse, err: unknown) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message })
  }
  console.error('[api] erreur inattendue :', err)
  const message = err instanceof Error ? err.message : 'Erreur serveur'
  return res.status(500).json({ error: message })
}

export function body<T = Record<string, unknown>>(req: VercelRequest): T {
  return (req.body ?? {}) as T
}

export function queryParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? ''
  return value ?? ''
}

export function requireMethod(req: VercelRequest, method: string) {
  if (req.method !== method) {
    throw new HttpError(405, `Méthode ${req.method ?? 'inconnue'} non autorisée (${method} attendue).`)
  }
}
