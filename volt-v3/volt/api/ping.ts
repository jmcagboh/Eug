// Fonction minimale de test (aucune dépendance) — à conserver comme sonde de vie.
export const config = { runtime: 'nodejs' }

export default function handler(_req: any, res: any) {
  res.status(200).json({
    pong: true,
    node: process.version,
    vercel: process.env.VERCEL ?? null,
    region: process.env.VERCEL_REGION ?? null,
  })
}
