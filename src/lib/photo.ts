export const SIZES = {
  "2x3": {
    label: "2 × 3",
    cm: "2 × 3 cm",
    width: 236,
    height: 354,
    usage: "KTP, kartu pelajar",
  },
  "3x4": {
    label: "3 × 4",
    cm: "3 × 4 cm",
    width: 354,
    height: 472,
    usage: "Lamaran kerja, ijazah",
  },
  "4x6": {
    label: "4 × 6",
    cm: "4 × 6 cm",
    width: 472,
    height: 709,
    usage: "SKCK, SIM",
  },
} as const

export type SizeKey = keyof typeof SIZES
export const SIZE_KEYS = Object.keys(SIZES) as SizeKey[]

export const BACKGROUNDS = [
  { key: "biru", label: "Biru", hex: "#1f56a8" },
  { key: "merah", label: "Merah", hex: "#c4202c" },
  { key: "hijau", label: "Hijau", hex: "#0a8f52" },
  { key: "putih", label: "Putih", hex: "#ffffff" },
] as const

export type BackgroundKey = (typeof BACKGROUNDS)[number]["key"]
export type Background = (typeof BACKGROUNDS)[number]

export type FaceFocus = {
  eyeX: number
  eyeY: number
  faceHeight: number
}

const FACE_CROP_FACTOR = 2.1
const FACE_EYE_LINE = 0.42

export const WORK_MAX = 1600
export const MODEL_BYTES = 99_998_062

export function backgroundFor(key: BackgroundKey): Background {
  return BACKGROUNDS.find((item) => item.key === key) ?? BACKGROUNDS[0]
}

export async function loadPhotoFile(file: Blob) {
  if (!file.type.startsWith("image/") || file.type === "image/svg+xml") {
    throw new Error("File ini bukan foto. Gunakan JPG, PNG, atau WebP.")
  }
  const url = URL.createObjectURL(file)
  const image = new Image()
  image.decoding = "async"
  image.src = url
  try {
    await image.decode()
  } catch {
    URL.revokeObjectURL(url)
    throw new Error("Foto tidak bisa dibaca. Coba file JPG atau PNG lain.")
  }
  if (!image.naturalWidth || !image.naturalHeight) {
    URL.revokeObjectURL(url)
    throw new Error("Foto tidak bisa dibaca. Coba file JPG atau PNG lain.")
  }
  return {
    image,
    url,
    width: image.naturalWidth,
    height: image.naturalHeight,
  }
}

export function prepareWorkingImage(image: HTMLImageElement) {
  const scale = Math.min(1, WORK_MAX / Math.max(image.naturalWidth, image.naturalHeight))
  const width = Math.max(1, Math.round(image.naturalWidth * scale))
  const height = Math.max(1, Math.round(image.naturalHeight * scale))
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext("2d")
  if (!context) {
    throw new Error("Canvas tidak tersedia di browser ini.")
  }
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = "high"
  context.drawImage(image, 0, 0, width, height)
  return canvas
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = "image/png", quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error("Gambar tidak bisa dibuat. Coba foto lain."))
      },
      type,
      quality,
    )
  })
}

async function applyJpegDpi(blob: Blob, dpi: number) {
  const buffer = new Uint8Array(await blob.arrayBuffer())
  if (
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff &&
    buffer[3] === 0xe0 &&
    buffer[6] === 0x4a &&
    buffer[7] === 0x46 &&
    buffer[8] === 0x49 &&
    buffer[9] === 0x46 &&
    buffer[10] === 0x00
  ) {
    buffer[13] = 1
    buffer[14] = (dpi >> 8) & 0xff
    buffer[15] = dpi & 0xff
    buffer[16] = (dpi >> 8) & 0xff
    buffer[17] = dpi & 0xff
  }
  return new Blob([buffer], { type: "image/jpeg" })
}

export async function composePhoto(
  cutout: ImageBitmap,
  background: Background,
  size: (typeof SIZES)[SizeKey],
  focus?: FaceFocus | null,
) {
  const ratio = size.width / size.height
  let cropWidth: number
  let cropHeight: number
  let sourceX: number
  let sourceY: number

  if (focus && focus.faceHeight > 0) {
    cropHeight = Math.min(focus.faceHeight * FACE_CROP_FACTOR, cutout.height)
    cropWidth = Math.min(cropHeight * ratio, cutout.width)
    cropHeight = cropWidth / ratio
    sourceX = Math.min(
      Math.max(focus.eyeX - cropWidth / 2, 0),
      cutout.width - cropWidth,
    )
    sourceY = Math.min(
      Math.max(focus.eyeY - cropHeight * FACE_EYE_LINE, 0),
      cutout.height - cropHeight,
    )
  } else {
    cropWidth = cutout.width
    cropHeight = cropWidth / ratio
    if (cropHeight > cutout.height) {
      cropHeight = cutout.height
      cropWidth = cropHeight * ratio
    }
    sourceX = (cutout.width - cropWidth) / 2
    sourceY = (cutout.height - cropHeight) / 2
  }

  const canvas = document.createElement("canvas")
  canvas.width = size.width
  canvas.height = size.height
  const context = canvas.getContext("2d")
  if (!context) {
    throw new Error("Canvas tidak tersedia di browser ini.")
  }
  context.fillStyle = background.hex
  context.fillRect(0, 0, size.width, size.height)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = "high"
  context.drawImage(
    cutout,
    sourceX,
    sourceY,
    cropWidth,
    cropHeight,
    0,
    0,
    size.width,
    size.height,
  )
  const raw = await canvasToBlob(canvas, "image/jpeg", 0.95)
  const blob = await applyJpegDpi(raw, 300)
  return {
    blob,
    url: URL.createObjectURL(blob),
    width: size.width,
    height: size.height,
  }
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function contrastText(hex: string) {
  const value = hex.replace("#", "")
  const red = parseInt(value.slice(0, 2), 16)
  const green = parseInt(value.slice(2, 4), 16)
  const blue = parseInt(value.slice(4, 6), 16)
  const luminance = (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255
  return luminance > 0.64 ? "#2a2723" : "#f4efe3"
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
