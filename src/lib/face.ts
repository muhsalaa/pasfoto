import { FaceDetector, FilesetResolver } from "@mediapipe/tasks-vision"
import type { FaceFocus } from "./photo"

let detectorPromise: Promise<FaceDetector> | null = null

function createDetector() {
  const wasmPath = new URL(
    `${import.meta.env.BASE_URL}models/mediapipe`,
    window.location.href,
  ).href
  const modelPath = new URL(
    `${import.meta.env.BASE_URL}models/face/blaze_face_short_range.tflite`,
    window.location.href,
  ).href
  return FilesetResolver.forVisionTasks(wasmPath).then((vision) =>
    FaceDetector.createFromOptions(vision, {
      baseOptions: { modelAssetPath: modelPath, delegate: "CPU" },
      runningMode: "IMAGE",
      minDetectionConfidence: 0.5,
    }),
  )
}

function getDetector() {
  if (!detectorPromise) {
    detectorPromise = createDetector().catch((error: unknown) => {
      detectorPromise = null
      throw error
    })
  }
  return detectorPromise
}

export async function detectFaceFocus(image: HTMLCanvasElement): Promise<FaceFocus | null> {
  try {
    const detector = await getDetector()
    const result = detector.detect(image)
    const faces = result.detections.filter(
      (item) => item.boundingBox && item.boundingBox.width > 0 && item.boundingBox.height > 0,
    )
    if (faces.length === 0) return null
    const best = faces.reduce((current, item) => {
      const a = current.boundingBox!
      const b = item.boundingBox!
      return b.width * b.height > a.width * a.height ? item : current
    })
    const box = best.boundingBox!
    const keypoints = best.keypoints
    let eyeX = box.originX + box.width / 2
    let eyeY = box.originY + box.height * 0.42
    if (keypoints.length >= 2) {
      eyeX = ((keypoints[0].x + keypoints[1].x) / 2) * image.width
      eyeY = ((keypoints[0].y + keypoints[1].y) / 2) * image.height
    }
    return { eyeX, eyeY, faceHeight: box.height }
  } catch (error) {
    console.error("Deteksi wajah gagal", error)
    return null
  }
}
