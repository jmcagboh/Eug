// Compression côté navigateur avant upload :
// redimensionne l'image (max ~1600px) et la convertit en JPEG/WebP léger.
// Évite d'envoyer des photos de téléphone de 5-12 Mo dans une fonction serveur.

export type CompressedImage = {
  dataBase64: string // sans le préfixe data:...;base64,
  contentType: 'image/jpeg' | 'image/webp'
  previewUrl: string // data URL complète pour l'aperçu
  sizeBytes: number
}

export async function compressImage(file: File, maxDimension = 1600, quality = 0.82): Promise<CompressedImage> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const image = await loadImage(objectUrl)

    let { width, height } = image
    if (width > maxDimension || height > maxDimension) {
      const ratio = Math.min(maxDimension / width, maxDimension / height)
      width = Math.round(width * ratio)
      height = Math.round(height * ratio)
    }

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas indisponible dans ce navigateur.')
    ctx.drawImage(image, 0, 0, width, height)

    // WebP quand supporté (meilleure compression), sinon JPEG.
    const supportsWebp = canvas.toDataURL('image/webp').startsWith('data:image/webp')
    const contentType: 'image/webp' | 'image/jpeg' = supportsWebp ? 'image/webp' : 'image/jpeg'
    const dataUrl = canvas.toDataURL(contentType, quality)
    const [header, base64] = dataUrl.split(',')
    const sizeBytes = Math.round((base64.length * 3) / 4)

    return {
      dataBase64: base64,
      contentType,
      previewUrl: dataUrl,
      sizeBytes,
    }
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("Impossible de lire l'image."))
    image.src = src
  })
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} Ko`
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`
}
