// Diagnostic temporaire — à supprimer après résolution.
// N'importe rien statiquement de sensible ; charge Neon à la demande pour capturer l'erreur.
export default async function handler(_req: any, res: any) {
  const info: Record<string, unknown> = {
    node: process.version,
    vercelEnv: process.env.VERCEL_ENV ?? null,
    hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
    hasAuthSecret: Boolean(process.env.AUTH_SECRET),
    cwd: process.cwd(),
  }

  try {
    const mod: any = await import('@neondatabase/serverless')
    info.neonImportOk = true
    info.neonExports = Object.keys(mod).slice(0, 12)
    try {
      const sql = mod.neon('postgresql://u:p@localhost/db?sslmode=require')
      info.neonFactoryType = typeof sql
    } catch (factoryError) {
      info.neonFactoryError = factoryError instanceof Error ? factoryError.message : String(factoryError)
    }
  } catch (error) {
    info.neonImportOk = false
    info.neonImportError =
      error instanceof Error ? `${error.name}: ${error.message}\n${error.stack ?? ''}` : String(error)
  }

  res.status(200).json(info)
}
