import { useEffect, useRef, useState, type DragEvent } from "react"
import {
  CameraIcon,
  DownloadIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import {
  BACKGROUNDS,
  SIZES,
  backgroundFor,
  canvasToBlob,
  composePhoto,
  contrastText,
  downloadBlob,
  formatBytes,
  loadPhotoFile,
  prepareWorkingImage,
  type BackgroundKey,
  type FaceFocus,
  type SizeKey,
} from "@/lib/photo"
import { decontaminate } from "@/lib/decontaminate"
import { detectFaceFocus } from "@/lib/face"
import { removeBackgroundInWorker } from "@/lib/remove-background"
import { cn } from "@/lib/utils"

type Source = {
  image: HTMLImageElement
  url: string
  width: number
  height: number
}

type Result = {
  blob: Blob
  url: string
  width: number
  height: number
}

type CameraState = "idle" | "starting" | "live" | "error"

const SIZE_ORDER: SizeKey[] = ["4x6", "3x4", "2x3"]

export function PhotoTool() {
  const [sizeKey, setSizeKey] = useState<SizeKey>("3x4")
  const [backgroundKey, setBackgroundKey] = useState<BackgroundKey>("biru")
  const [cameraState, setCameraState] = useState<CameraState>("idle")
  const [source, setSource] = useState<Source | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const [processing, setProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [phase, setPhase] = useState<"loading" | "working">("loading")
  const [error, setError] = useState<string | null>(null)
  const [composing, setComposing] = useState(false)
  const [dragging, setDragging] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const sourceUrlRef = useRef<string | null>(null)
  const resultUrlRef = useRef<string | null>(null)
  const cutoutRef = useRef<ImageBitmap | null>(null)
  const focusRef = useRef<FaceFocus | null>(null)
  const runIdRef = useRef(0)
  const composeIdRef = useRef(0)
  const cameraTokenRef = useRef(0)
  const mountedRef = useRef(true)
  const dragDepthRef = useRef(0)

  const size = SIZES[sizeKey]
  const background = backgroundFor(backgroundKey)
  const isLive = cameraState === "live"
  const isStarting = cameraState === "starting"

  const status = composing
    ? "Memperbarui hasil"
    : processing
      ? "Membuat foto"
      : result
        ? "Foto siap"
        : isLive
          ? "Kamera aktif"
          : isStarting
            ? "Menyiapkan kamera"
            : "Kamera mati"

  const hint = processing
    ? "Model berjalan di perangkat Anda. Jangan tutup halaman."
    : result
      ? "Ganti ukuran atau latar di bawah. Model tidak diulang."
      : isLive
        ? "Posisikan wajah di dalam garis. Ukuran ada di bawah."
        : source
          ? "Periksa pesan di bawah, lalu coba lagi."
          : "Nyalakan kamera, atau pilih file dari galeri."

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      stopStream()
      if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
      if (resultUrlRef.current) URL.revokeObjectURL(resultUrlRef.current)
      cutoutRef.current?.close()
    }
  }, [])

  function stopStream() {
    cameraTokenRef.current += 1
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    if (videoRef.current) videoRef.current.srcObject = null
  }

  function stopCamera() {
    stopStream()
    setCameraState("idle")
  }

  async function startCamera() {
    if (streamRef.current) return
    const token = ++cameraTokenRef.current
    setCameraState("starting")
    setError(null)
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Browser ini tidak mendukung kamera langsung.")
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 1920 },
          height: { ideal: 1440 },
        },
        audio: false,
      })
      if (token !== cameraTokenRef.current || !mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      streamRef.current = stream
      const video = videoRef.current
      if (!video) {
        stopStream()
        setCameraState("idle")
        return
      }
      video.srcObject = stream
      await video.play()
      if (token !== cameraTokenRef.current || !mountedRef.current) return
      setCameraState("live")
    } catch (cause) {
      if (token !== cameraTokenRef.current || !mountedRef.current) return
      stopStream()
      setCameraState("error")
      const name = cause instanceof Error ? cause.name : ""
      if (name === "NotAllowedError" || name === "SecurityError") {
        setError("Izin kamera ditolak. Beri izin di pengaturan browser, atau pilih file.")
      } else if (name === "NotFoundError" || name === "OverconstrainedError") {
        setError("Kamera tidak ditemukan. Pilih file dari galeri.")
      } else if (name === "NotReadableError") {
        setError("Kamera sedang dipakai aplikasi lain. Tutup aplikasi itu, atau pilih file.")
      } else {
        setError(cause instanceof Error ? cause.message : "Kamera tidak bisa dibuka.")
      }
    }
  }

  function capture() {
    const video = videoRef.current
    if (!video || !video.videoWidth || !video.videoHeight) return
    const canvas = document.createElement("canvas")
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const context = canvas.getContext("2d")
    if (!context) return
    context.drawImage(video, 0, 0)
    canvas.toBlob(
      (blob) => {
        if (blob) void acceptBlob(blob)
        else setError("Foto tidak bisa diambil. Coba lagi.")
      },
      "image/jpeg",
      0.95,
    )
  }

  async function acceptBlob(blob: Blob) {
    try {
      const photo = await loadPhotoFile(blob)
      if (!mountedRef.current) {
        URL.revokeObjectURL(photo.url)
        return
      }
      adoptSource(photo)
      void generate(photo)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Foto tidak bisa dibaca.")
    }
  }

  async function handleFile(file: Blob) {
    setError(null)
    try {
      const photo = await loadPhotoFile(file)
      if (!mountedRef.current) {
        URL.revokeObjectURL(photo.url)
        return
      }
      adoptSource(photo)
      void generate(photo)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Foto tidak bisa dibaca.")
    }
  }

  function clearResultUrl() {
    if (resultUrlRef.current) {
      URL.revokeObjectURL(resultUrlRef.current)
      resultUrlRef.current = null
    }
  }

  function adoptResult(composed: Result) {
    const previous = resultUrlRef.current
    resultUrlRef.current = composed.url
    setResult(composed)
    if (previous) window.setTimeout(() => URL.revokeObjectURL(previous), 1000)
  }

  function adoptSource(photo: Source) {
    stopCamera()
    composeIdRef.current += 1
    if (sourceUrlRef.current) URL.revokeObjectURL(sourceUrlRef.current)
    sourceUrlRef.current = photo.url
    clearResultUrl()
    cutoutRef.current?.close()
    cutoutRef.current = null
    focusRef.current = null
    setSource(photo)
    setResult(null)
    setError(null)
    setComposing(false)
    setProcessing(false)
    setProgress(0)
  }

  async function generate(photo: Source) {
    const runId = ++runIdRef.current
    const currentSize = SIZES[sizeKey]
    const currentBackground = backgroundFor(backgroundKey)
    setProcessing(true)
    setError(null)
    setProgress(0)
    setPhase("loading")
    try {
      const working = prepareWorkingImage(photo.image)
      const focus = await detectFaceFocus(working)
      if (runId !== runIdRef.current || !mountedRef.current) return
      focusRef.current = focus
      const sourceBlob = await canvasToBlob(working, "image/jpeg", 0.95)
      if (runId !== runIdRef.current || !mountedRef.current) return
      const cutoutBlob = await removeBackgroundInWorker(sourceBlob, {
        onProgress: setProgress,
        onWorking: () => setPhase("working"),
      })
      if (runId !== runIdRef.current || !mountedRef.current) return
      const rawCutout = await createImageBitmap(cutoutBlob)
      if (runId !== runIdRef.current || !mountedRef.current) {
        rawCutout.close()
        return
      }
      const cleanedCanvas = decontaminate(working, rawCutout)
      const cutout = await createImageBitmap(cleanedCanvas)
      rawCutout.close()
      if (runId !== runIdRef.current || !mountedRef.current) {
        cutout.close()
        return
      }
      cutoutRef.current?.close()
      cutoutRef.current = cutout
      const composed = await composePhoto(cutout, currentBackground, currentSize, focus)
      if (runId !== runIdRef.current || !mountedRef.current) {
        URL.revokeObjectURL(composed.url)
        return
      }
      adoptResult(composed)
      setProgress(100)
    } catch (cause) {
      console.error(cause)
      if (runId === runIdRef.current && mountedRef.current) {
        setError(
          "Mesin foto gagal dijalankan. Untuk pemakaian pertama, sambungkan internet agar model dan deteksi wajah sekitar 110 MB bisa diunduh. Lalu coba lagi.",
        )
      }
    } finally {
      if (runId === runIdRef.current && mountedRef.current) setProcessing(false)
    }
  }

  async function recompose(nextSize: SizeKey, nextBackground: BackgroundKey) {
    if (!cutoutRef.current || processing) return
    setError(null)
    setComposing(true)
    const sequence = ++composeIdRef.current
    try {
      const composed = await composePhoto(
        cutoutRef.current,
        backgroundFor(nextBackground),
        SIZES[nextSize],
        focusRef.current,
      )
      if (sequence !== composeIdRef.current || !mountedRef.current) {
        URL.revokeObjectURL(composed.url)
        return
      }
      adoptResult(composed)
    } catch (cause) {
      console.error(cause)
      if (sequence === composeIdRef.current && mountedRef.current) {
        setError("Hasil tidak bisa diperbarui. Coba lagi.")
      }
    } finally {
      if (sequence === composeIdRef.current && mountedRef.current) setComposing(false)
    }
  }

  function chooseSize(next: SizeKey) {
    setSizeKey(next)
    if (processing) return
    if (cutoutRef.current) void recompose(next, backgroundKey)
  }

  function chooseBackground(next: BackgroundKey) {
    setBackgroundKey(next)
    if (processing) return
    if (cutoutRef.current) void recompose(sizeKey, next)
  }

  function reset() {
    runIdRef.current += 1
    composeIdRef.current += 1
    stopCamera()
    if (sourceUrlRef.current) {
      URL.revokeObjectURL(sourceUrlRef.current)
      sourceUrlRef.current = null
    }
    clearResultUrl()
    cutoutRef.current?.close()
    cutoutRef.current = null
    focusRef.current = null
    setSource(null)
    setResult(null)
    setError(null)
    setComposing(false)
    setProcessing(false)
    setProgress(0)
    void startCamera()
  }

  function retry() {
    if (processing) return
    if (cutoutRef.current) {
      void recompose(sizeKey, backgroundKey)
      return
    }
    if (source) void generate(source)
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    dragDepthRef.current = 0
    setDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) void handleFile(file)
  }

  return (
    <div
      className="bg-secondary/60 p-4 sm:p-6"
      onDragEnter={(event) => {
        event.preventDefault()
        dragDepthRef.current += 1
        setDragging(true)
      }}
      onDragOver={(event) => event.preventDefault()}
      onDragLeave={(event) => {
        event.preventDefault()
        dragDepthRef.current -= 1
        if (dragDepthRef.current <= 0) {
          dragDepthRef.current = 0
          setDragging(false)
        }
      }}
      onDrop={onDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          if (file) void handleFile(file)
        }}
      />

      <div className="flex items-baseline justify-between gap-4 border-b border-border pb-3">
        <h2 className="font-serif text-2xl leading-none">Pas foto</h2>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {status}
        </p>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{hint}</p>

      <div className="mx-auto mt-3 w-full max-w-[250px] sm:max-w-[330px]">
        <div
          className="relative overflow-hidden bg-foreground"
          style={{ aspectRatio: `${size.width} / ${size.height}` }}
        >
          <video
            ref={videoRef}
            className={cn(
              "absolute inset-0 h-full w-full object-cover transition-opacity duration-150",
              isLive ? "opacity-100" : "opacity-0",
            )}
            autoPlay
            muted
            playsInline
            aria-label="Pratinjau kamera"
          />

          {source && !result && (
            <img
              src={source.url}
              alt="Foto yang akan dibuat"
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}

          {result && (
            <img
              src={result.url}
              alt={`Pas foto ${size.cm} dengan latar ${background.label.toLowerCase()}`}
              className="absolute inset-0 h-full w-full object-cover"
            />
          )}

          {!source && !isLive && !isStarting && (
            <div
              className="absolute inset-0 flex flex-col items-center justify-center gap-4 p-4 text-center"
              style={{ backgroundColor: background.hex, color: contrastText(background.hex) }}
            >
              <div>
                <p className="font-serif text-2xl leading-none">{size.cm}</p>
                <p className="mt-1 font-mono text-[10px] opacity-70">300 dpi</p>
              </div>
              <Button variant="secondary" size="lg" onClick={startCamera}>
                <CameraIcon data-icon="inline-start" />
                Nyalakan kamera
              </Button>
              <p className="text-xs opacity-80">Atau pilih file di bawah.</p>
            </div>
          )}

          {isLive && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-[6%] h-[62%] w-[44%] -translate-x-1/2 rounded-[50%] border border-white/70 mix-blend-difference"
              />
              <div className="absolute inset-x-0 bottom-0 flex justify-center p-3">
                <Button size="lg" onClick={capture}>
                  <CameraIcon data-icon="inline-start" />
                  Ambil foto
                </Button>
              </div>
            </>
          )}

          {isStarting && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-foreground text-background">
              <Spinner className="size-5" aria-label="Menyiapkan kamera" />
              <span className="text-sm">Menyiapkan kamera</span>
            </div>
          )}

          {processing && (
            <div className="absolute inset-0 flex flex-col justify-end bg-foreground/85 p-4 text-background">
              <div className="flex items-center gap-2 text-sm">
                <Spinner className="size-4" aria-label="Memproses foto" />
                <span>{phase === "loading" ? "Menyiapkan mesin foto" : "Memproses foto"}</span>
                <span className="ml-auto font-mono text-xs">{progress}%</span>
              </div>
              <Progress
                value={progress}
                className="mt-3 bg-background/25 [&_[data-slot=progress-indicator]]:bg-background"
              />
              <p className="mt-2 text-xs text-background/70">
                {phase === "loading"
                  ? "Model dan deteksi wajah sekitar 110 MB diunduh sekali. Setelah itu tersimpan di browser."
                  : "Model berjalan di perangkat Anda. Jangan tutup halaman."}
              </p>
            </div>
          )}

          {dragging && (
            <div className="absolute inset-0 flex items-center justify-center bg-foreground/55">
              <span className="bg-background px-3 py-1.5 text-sm font-medium">Lepaskan foto</span>
            </div>
          )}
        </div>
      </div>

      {result && (
        <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 font-mono text-[11px] text-muted-foreground">
          <span>{size.cm}</span>
          <span>
            {result.width} × {result.height} px
          </span>
          <span>{formatBytes(result.blob.size)}</span>
        </div>
      )}

      {error && (
        <Alert variant="destructive" className="mt-3">
          <TriangleAlertIcon />
          <AlertTitle>Ada yang gagal</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {source && !processing && error && (
        <Button size="lg" className="mt-3 w-full" onClick={retry}>
          <RefreshCwIcon data-icon="inline-start" />
          Coba lagi
        </Button>
      )}

      <div className="mt-4 flex flex-col gap-5 border-t border-border pt-4">
        <SizeControl value={sizeKey} onChange={chooseSize} disabled={processing} />
        <BackgroundControl value={backgroundKey} onChange={chooseBackground} disabled={processing} />
      </div>

      {result && (
        <Button
          size="lg"
          className="mt-4 w-full"
          disabled={composing}
          onClick={() => downloadBlob(result.blob, `pas-foto-${sizeKey}-${backgroundKey}.jpg`)}
        >
          <DownloadIcon data-icon="inline-start" />
          Unduh JPG
        </Button>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm">
        {source && (
          <button
            type="button"
            className="inline-flex items-center gap-1.5 border-b-2 border-current pb-0.5 font-medium transition-colors duration-150 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            onClick={reset}
            disabled={processing}
          >
            <RotateCcwIcon className="size-3.5" />
            Ambil ulang
          </button>
        )}
        <button
          type="button"
          className="border-b-2 border-current pb-0.5 font-medium transition-colors duration-150 hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
          onClick={() => fileInputRef.current?.click()}
          disabled={processing}
        >
          Pilih file
        </button>
      </div>
    </div>
  )
}

function SizeControl({
  value,
  onChange,
  disabled,
}: {
  value: SizeKey
  onChange: (value: SizeKey) => void
  disabled?: boolean
}) {
  return (
    <div>
      <p id="ukuran-label" className="text-xs font-medium text-muted-foreground">
        Ukuran
      </p>
      <ToggleGroup
        type="single"
        value={value}
        onValueChange={(next) => {
          if (next) onChange(next as SizeKey)
        }}
        aria-labelledby="ukuran-label"
        className="mt-2 w-full"
        spacing={0}
        disabled={disabled}
      >
        {SIZE_ORDER.map((key) => (
          <ToggleGroupItem
            key={key}
            value={key}
            size="lg"
            className="flex-1 border border-border border-l-0 font-mono text-xs first:border-l data-[state=on]:border-primary data-[state=on]:bg-primary data-[state=on]:text-primary-foreground"
          >
            {SIZES[key].label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      <p className="mt-2 font-mono text-[11px] text-muted-foreground">
        {SIZES[value].width} × {SIZES[value].height} px pada 300 dpi
      </p>
    </div>
  )
}

function BackgroundControl({
  value,
  onChange,
  disabled,
}: {
  value: BackgroundKey
  onChange: (value: BackgroundKey) => void
  disabled?: boolean
}) {
  return (
    <div>
      <p id="latar-label" className="text-xs font-medium text-muted-foreground">
        Latar
      </p>
      <ToggleGroup
        type="single"
        value={value}
        onValueChange={(next) => {
          if (next) onChange(next as BackgroundKey)
        }}
        aria-labelledby="latar-label"
        className="mt-2 w-full"
        spacing={0}
        disabled={disabled}
      >
        {BACKGROUNDS.map((item) => (
          <ToggleGroupItem
            key={item.key}
            value={item.key}
            size="lg"
            className="h-14 flex-1 flex-col gap-1 border border-border border-l-0 px-1 text-xs first:border-l data-[state=on]:border-primary data-[state=on]:bg-transparent data-[state=on]:ring-1 data-[state=on]:ring-primary data-[state=on]:ring-inset"
          >
            <span
              aria-hidden="true"
              className="size-6 border border-foreground/15"
              style={{ backgroundColor: item.hex }}
            />
            {item.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
