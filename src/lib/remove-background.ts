import { MODEL_BYTES } from "./photo"

type Handlers = {
  onProgress: (percent: number) => void
  onWorking: () => void
}

export function removeBackgroundInWorker(blob: Blob, handlers: Handlers) {
  return new Promise<Blob>((resolve, reject) => {
    const worker = new Worker(new URL("./remove-background.worker.ts", import.meta.url), {
      type: "module",
    })
    const publicPath = new URL(`${import.meta.env.BASE_URL}models/`, window.location.href).href
    let settled = false

    function finish(action: () => void) {
      if (settled) return
      settled = true
      worker.terminate()
      action()
    }

    worker.onmessage = (event: MessageEvent) => {
      const data = event.data as
        | { type: "progress"; key: string; current: number }
        | { type: "done"; blob: Blob }
        | { type: "error"; message: string }
      if (data.type === "progress") {
        const percent = Math.min(99, Math.round((data.current / MODEL_BYTES) * 100))
        handlers.onProgress(percent)
        if (data.current >= MODEL_BYTES * 0.995) handlers.onWorking()
        return
      }
      if (data.type === "done") {
        finish(() => resolve(data.blob))
        return
      }
      finish(() => reject(new Error(data.message)))
    }

    worker.onerror = () => {
      finish(() => reject(new Error("Worker gagal dimuat.")))
    }

    worker.postMessage({ blob, publicPath })
  })
}
