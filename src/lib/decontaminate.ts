const ALPHA_FLOOR = 8
const BACKGROUND_RADIUS = 12

function clampColor(value: number) {
  return Math.min(255, Math.max(0, Math.round(value)))
}

export function decontaminate(source: HTMLCanvasElement, cutout: ImageBitmap) {
  const width = cutout.width
  const height = cutout.height
  const cutoutCanvas = document.createElement("canvas")
  cutoutCanvas.width = width
  cutoutCanvas.height = height
  const cutoutContext = cutoutCanvas.getContext("2d", { willReadFrequently: true })
  if (!cutoutContext) return cutoutCanvas
  cutoutContext.drawImage(cutout, 0, 0)
  const cutoutImage = cutoutContext.getImageData(0, 0, width, height)
  const pixels = cutoutImage.data

  const sourceCanvas = document.createElement("canvas")
  sourceCanvas.width = width
  sourceCanvas.height = height
  const sourceContext = sourceCanvas.getContext("2d", { willReadFrequently: true })
  if (!sourceContext) return cutoutCanvas
  sourceContext.drawImage(source, 0, 0, width, height)
  const sourcePixels = sourceContext.getImageData(0, 0, width, height).data

  let globalRed = 0
  let globalGreen = 0
  let globalBlue = 0
  let globalCount = 0
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < ALPHA_FLOOR) {
      globalRed += sourcePixels[i]
      globalGreen += sourcePixels[i + 1]
      globalBlue += sourcePixels[i + 2]
      globalCount += 1
    }
  }
  const globalBackground: [number, number, number] = globalCount
    ? [globalRed / globalCount, globalGreen / globalCount, globalBlue / globalCount]
    : [255, 255, 255]

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const i = (y * width + x) * 4
      const alpha8 = pixels[i + 3]
      if (alpha8 < ALPHA_FLOOR) {
        pixels[i + 3] = 0
        continue
      }
      if (alpha8 === 255) continue

      let red = 0
      let green = 0
      let blue = 0
      let count = 0
      const minY = Math.max(0, y - BACKGROUND_RADIUS)
      const maxY = Math.min(height - 1, y + BACKGROUND_RADIUS)
      const minX = Math.max(0, x - BACKGROUND_RADIUS)
      const maxX = Math.min(width - 1, x + BACKGROUND_RADIUS)
      for (let sampleY = minY; sampleY <= maxY; sampleY += 2) {
        for (let sampleX = minX; sampleX <= maxX; sampleX += 2) {
          const j = (sampleY * width + sampleX) * 4
          if (pixels[j + 3] < ALPHA_FLOOR) {
            red += sourcePixels[j]
            green += sourcePixels[j + 1]
            blue += sourcePixels[j + 2]
            count += 1
          }
        }
      }

      const background = count
        ? [red / count, green / count, blue / count]
        : globalBackground
      const alpha = alpha8 / 255
      const remaining = 1 - alpha
      pixels[i] = clampColor((sourcePixels[i] - remaining * background[0]) / alpha)
      pixels[i + 1] = clampColor((sourcePixels[i + 1] - remaining * background[1]) / alpha)
      pixels[i + 2] = clampColor((sourcePixels[i + 2] - remaining * background[2]) / alpha)
    }
  }

  cutoutContext.putImageData(cutoutImage, 0, 0)
  return cutoutCanvas
}
