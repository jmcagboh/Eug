import { neon } from '@neondatabase/serverless'

// La chaîne de connexion Neon est lue uniquement côté serveur (variable d'environnement Vercel).
const connectionString = process.env.DATABASE_URL || ''

// `any` volontaire : le driver Neon en HTTP accepte à la fois le tagged template
// et l'appel direct sql(requete, params), ce qui simplifie les requêtes dynamiques.
/* eslint-disable @typescript-eslint/no-explicit-any */
export let sql: any = null
export let initError: string | null = null

if (connectionString) {
  try {
    sql = neon(connectionString)
  } catch (error) {
    initError = error instanceof Error ? error.message : String(error)
    sql = null
  }
}

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function db(): any {
  if (!connectionString) {
    throw new HttpError(
      503,
      'Base de données non configurée : ajoute DATABASE_URL (Neon) dans les variables d’environnement Vercel.'
    )
  }
  if (!sql) {
    throw new HttpError(
      503,
      `Connexion Neon invalide : ${initError ?? 'vérifie la chaîne DATABASE_URL.'}`
    )
  }
  return sql
}
