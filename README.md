# Pas Foto

Alat pas foto formal yang berjalan sepenuhnya di browser. Ambil foto di dalam bingkai, pilih ukuran 4×6, 3×4, atau 2×3, pilih latar, lalu unduh JPG 300 dpi.

## Stack

React 19, Vite, Tailwind CSS v4, shadcn/ui, `@imgly/background-removal`, `vite-plugin-pwa`.

## Jalankan

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Cara kerja

1. Kamera atau file menjadi sumber foto. Bingkai di layar mengikuti rasio ukuran yang dipilih.
2. Sumber diskalakan ke maksimum 1600 px. Detektor wajah MediaPipe mencari wajah dan titik mata. Jika wajah tidak ditemukan, crop memakai tengah bingkai.
3. Web Worker menjalankan ISNet `isnet_fp16` lewat ONNX Runtime Web pada frame penuh. Model mengembalikan PNG dengan alpha.
4. Aplikasi membersihkan warna latar lama dari piksel tepi (edge decontamination). Warna latar di sekitar subjek diambil dari sumber, lalu kontribusinya dihapus dari piksel semi-transparan. Ini mengurangi aura terang di rambut dan bahu.
5. Untuk ukuran yang dipilih, aplikasi memotong cutout di sekitar wajah. Tinggi crop mengikuti wajah, dan garis mata berada di 42% dari atas. Hasilnya digambar di atas warna latar.
6. Hasil diekspor sebagai JPEG kualitas 0,95, lalu header JFIF diubah ke 300 dpi.

Ganti ukuran atau warna tidak menjalankan model lagi. Aplikasi hanya memotong ulang dan menyusun ulang cutout yang tersimpan di memori.

## Kamera

- Pratinjau kamera tampil langsung di dalam bingkai. Tombol Nyalakan kamera memulai `getUserMedia`. Ini butuh localhost atau HTTPS.
- Tombol Pilih file adalah jalur cadangan. Ini bekerja tanpa HTTPS. Di ponsel, pemilih file dapat membuka kamera bawaan.
- Kamera dan file memakai bingkai yang sama. Bingkai menjadi komposisi akhir; tidak ada editor geser atau zoom.

## Model dan aset

Aset berasal dari paket data IMG.LY 1.7.0 dan disimpan di `public/models`. Model yang dipakai adalah `isnet_fp16` (84 MB) dan runtime WASM CPU (11 MB). Detektor wajah memakai MediaPipe `blaze_face_short_range` (0,2 MB) dan runtime WASM MediaPipe (14 MB). Total unduhan pertama sekitar 110 MB. `publicPath` diatur ke URL absolut `models/` dari halaman.

Untuk memperbarui aset:

1. Unduh `https://staticimgly.com/@imgly/background-removal-data/<versi>/package.tgz`.
2. Salin chunk untuk `/models/isnet_fp16` dan `/onnxruntime-web/ort-wasm-simd-threaded.*` ke `public/models`, lalu tulis ulang `resources.json` untuk entri tersebut.
3. Salin `node_modules/@mediapipe/tasks-vision/wasm/*` ke `public/models/mediapipe/`.
4. Unduh model `blaze_face_short_range.tflite` ke `public/models/face/`.
5. Sesuaikan `MODEL_BYTES` di `src/lib/photo.ts` bila ukuran model berubah.

## Offline

- Service worker menyimpan app shell setelah kunjungan pertama.
- Model disimpan saat pertama dipakai lewat runtime cache.
- Kamera butuh HTTPS atau localhost.
- Di hosting statis, set header berikut agar onnxruntime memakai multi-thread:
  - `Cross-Origin-Opener-Policy: same-origin`
  - `Cross-Origin-Embedder-Policy: require-corp`

Tanpa header itu alat tetap berjalan, tetapi memakai satu thread. Berkas `public/_headers` sudah disiapkan untuk Netlify dan Cloudflare Pages.

## Batas

- Crop mengikuti wajah. Jika wajah tidak terdeteksi, foto dipotong di tengah sesuai rasio ukuran.
- Kualitas potongan bergantung pada foto. Latar polos dan cahaya rata memberi hasil terbaik.
- Edge decontamination mengurangi aura dari warna latar lama. Ini tidak dapat menghapus objek padat seperti kursi yang ikut terpotong di dalam mask.
- Kunjungan pertama dan pemakaian pertama butuh internet untuk mengunduh model dan detektor wajah sekitar 110 MB.
- Ukuran dan warna latar adalah kebiasaan, bukan aturan nasional. Periksa ketentuan instansi.
