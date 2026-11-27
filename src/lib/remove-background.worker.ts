import { removeBackground } from "@imgly/background-removal"

type WorkerScope = {
  addEventListener: (
    type: "message",
    listener: (event: MessageEvent<{ blob: Blob; publicPath: string }>) => void,
  ) => void
  postMessage: (
    message:
      | { type: "progress"; key: string; current: number }
      | { type: "done"; blob: Blob }
      | { type: "error"; message: string },
  ) => void
}

const scope = self as unknown as WorkerScope
let reportedBytes = new Map<string, number>()

scope.addEventListener("message", (event) => {
  const { blob, publicPath } = event.data
  removeBackground(blob, {
    publicPath,
    model: "isnet_fp16",
    device: "cpu",
    output: { format: "image/png" },
    progress: (key, current) => {
      reportedBytes.set(key, current)
      let total = 0
      reportedBytes.forEach((value) => {
        total += value
      })
      scope.postMessage({ type: "progress", key, current: total })
    },
  })
    .then((result) => {
      reportedBytes = new Map()
      scope.postMessage({ type: "done", blob: result })
    })
    .catch((error: unknown) => {
      reportedBytes = new Map()
      scope.postMessage({
        type: "error",
        message: error instanceof Error ? error.message : "Pemisahan latar gagal.",
      })
    })
})
