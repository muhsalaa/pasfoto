import { LockKeyholeIcon } from "lucide-react"
import { PhotoTool } from "@/components/photo-tool"
import { SIZES, SIZE_KEYS } from "@/lib/photo"
import { cn } from "@/lib/utils"

const steps = [
  {
    title: "Ambil",
    text: "Gunakan kamera HP atau webcam. Wajah di dalam bingkai menjadi komposisi foto.",
  },
  {
    title: "Pilih",
    text: "Pilih ukuran dan warna latar di bawah bingkai.",
  },
  {
    title: "Unduh",
    text: "Simpan JPG 300 dpi. File siap diunggah atau dicetak.",
  },
]

const privacyRows = [
  {
    title: "Model di perangkat",
    text: "File model diunduh sekali, sekitar 54 MB. Setelah tersimpan, pemisahan latar berjalan tanpa jaringan.",
  },
  {
    title: "Tanpa unggahan",
    text: "Foto, hasil potongan, dan file akhir tidak dikirim ke server mana pun.",
  },
  {
    title: "Bisa dipasang",
    text: "Tambahkan ke layar utama. Setelah pemakaian pertama, alat ini bisa dibuka tanpa internet.",
  },
  {
    title: "Tanpa simpanan foto",
    text: "Foto hanya ada di memori tab ini. Muat ulang halaman untuk menghapusnya.",
  },
]

function App() {
  return (
    <div id="atas" className="min-h-dvh">
      <a
        href="#alat"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:ring-2 focus:ring-ring"
      >
        Langsung ke alat
      </a>

      <header className="border-b-2 border-foreground">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-5 sm:px-8">
          <a href="#atas" className="font-serif text-[22px] leading-none tracking-[-0.01em]">
            Pas Foto
          </a>
          <nav aria-label="Bagian halaman" className="hidden items-center gap-6 text-sm md:flex">
            <a href="#cara-kerja" className="transition-colors duration-150 hover:text-primary">
              Cara kerja
            </a>
            <a href="#ukuran" className="transition-colors duration-150 hover:text-primary">
              Ukuran
            </a>
            <a href="#privasi" className="transition-colors duration-150 hover:text-primary">
              Privasi
            </a>
          </nav>
          <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <LockKeyholeIcon className="size-3.5" aria-hidden="true" />
            Tanpa unggahan
          </p>
        </div>
      </header>

      <main>
        <section className="mx-auto max-w-[1180px] px-5 pb-14 pt-9 sm:px-8 lg:pb-20 lg:pt-14">
          <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-6 lg:pt-6">
              <h1 className="font-serif text-[clamp(2.6rem,5vw,4rem)] leading-[1.02] tracking-[-0.01em]">
                <span className="block">Pas foto resmi,</span>
                <span className="block">tanpa studio.</span>
              </h1>
              <p className="mt-5 max-w-[34ch] text-[17px] leading-relaxed text-muted-foreground sm:text-lg">
                Ambil foto dari HP atau webcam, lalu pilih ukuran dan latar.
              </p>
              <p className="mt-5 flex items-center gap-2 text-sm text-muted-foreground">
                <LockKeyholeIcon className="size-4" aria-hidden="true" />
                Foto diproses di perangkat ini.
              </p>

              <dl className="mt-9 hidden max-w-[390px] grid-cols-3 gap-4 border-t border-border pt-4 sm:grid">
                <div>
                  <dt className="text-xs text-muted-foreground">Ukuran</dt>
                  <dd className="mt-1 font-mono text-xs">2×3, 3×4, 4×6</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Resolusi</dt>
                  <dd className="mt-1 font-mono text-xs">300 dpi</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Format</dt>
                  <dd className="mt-1 font-mono text-xs">JPG</dd>
                </div>
              </dl>
            </div>

            <div id="alat" className="scroll-mt-8 lg:col-span-5 lg:col-start-8">
              <PhotoTool />
            </div>
          </div>
        </section>

        <section id="cara-kerja" className="border-t border-border">
          <div className="mx-auto max-w-[1180px] px-5 py-14 sm:px-8 lg:py-20">
            <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-4">
                <h2 className="font-serif text-3xl leading-tight sm:text-4xl">Tiga langkah, satu foto.</h2>
                <p className="mt-3 max-w-[30ch] text-sm leading-relaxed text-muted-foreground">
                  Tanpa akun, tanpa unggahan, tanpa antre di studio.
                </p>
              </div>
              <ol className="grid border-t-2 border-foreground sm:grid-cols-3 lg:col-span-8">
                {steps.map((item, index) => (
                  <li
                    key={item.title}
                    className={cn(
                      "py-5 sm:px-6 sm:py-4",
                      index > 0 && "border-t border-border sm:border-l sm:border-t-0",
                      index === 0 && "sm:pl-0",
                    )}
                  >
                    <span className="font-mono text-[11px] text-muted-foreground">
                      0{index + 1}
                    </span>
                    <h3 className="mt-2 font-medium">{item.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{item.text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="ukuran" className="border-t border-border bg-secondary/40">
          <div className="mx-auto max-w-[1180px] px-5 py-14 sm:px-8 lg:py-20">
            <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-4">
                <h2 className="font-serif text-3xl leading-tight sm:text-4xl">Ukuran cetak.</h2>
                <p className="mt-3 max-w-[32ch] text-sm leading-relaxed text-muted-foreground">
                  Semua file memakai 300 dpi. Itu resolusi yang biasa diminta percetakan foto.
                </p>
                <p className="mt-4 max-w-[34ch] text-xs leading-relaxed text-muted-foreground">
                  Ketentuan tiap instansi bisa berbeda. Periksa pengumuman resmi sebelum mencetak.
                </p>
              </div>
              <div className="lg:col-span-8">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-y-2 border-foreground text-xs text-muted-foreground">
                      <th scope="col" className="py-2 pr-4 font-medium">
                        Ukuran
                      </th>
                      <th scope="col" className="py-2 pr-4 font-medium">
                        Pixel
                      </th>
                      <th scope="col" className="py-2 font-medium">
                        Umum untuk
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {SIZE_KEYS.map((key) => (
                      <tr key={key} className="border-b border-border">
                        <td className="py-4 pr-4 font-mono text-sm">{SIZES[key].cm}</td>
                        <td className="py-4 pr-4 font-mono text-xs text-muted-foreground">
                          {SIZES[key].width} × {SIZES[key].height} px
                        </td>
                        <td className="py-4 text-sm">{SIZES[key].usage}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
                  Latar biru lazim untuk lamaran kerja. Merah dipakai untuk SKCK dan CPNS. Hijau
                  berguna untuk chroma key atau kebutuhan desain.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="privasi" className="border-t-2 border-foreground">
          <div className="mx-auto max-w-[1180px] px-5 py-14 sm:px-8 lg:py-20">
            <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
              <div className="lg:col-span-5">
                <h2 className="font-serif text-3xl leading-tight sm:text-4xl">
                  Fotonya tidak ke mana-mana.
                </h2>
                <p className="mt-4 max-w-[38ch] text-sm leading-relaxed text-muted-foreground">
                  Tidak ada server, tidak ada akun, tidak ada riwayat foto. Model pemisah latar
                  berjalan di browser Anda.
                </p>
              </div>
              <dl className="border-t-2 border-foreground lg:col-span-7">
                {privacyRows.map((row) => (
                  <div
                    key={row.title}
                    className="grid gap-1 border-b border-border py-4 sm:grid-cols-[1fr_1.7fr] sm:gap-6"
                  >
                    <dt className="text-sm font-medium">{row.title}</dt>
                    <dd className="text-sm leading-relaxed text-muted-foreground">{row.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-foreground">
        <div className="mx-auto flex max-w-[1180px] flex-col gap-4 px-5 py-8 sm:flex-row sm:items-end sm:justify-between sm:px-8">
          <div>
            <p className="font-serif text-xl leading-none">Pas Foto</p>
            <p className="mt-2 text-xs text-muted-foreground">Alat gratis untuk dokumen Indonesia.</p>
          </div>
          <p className="max-w-[44ch] text-xs leading-relaxed text-muted-foreground">
            Bukan layanan resmi. Ukuran dan warna latar mengikuti ketentuan instansi yang Anda tuju.
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
