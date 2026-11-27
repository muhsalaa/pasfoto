import { fileURLToPath, URL } from "node:url"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { VitePWA } from "vite-plugin-pwa"

const isolationHeaders = {
  "Cross-Origin-Opener-Policy": "same-origin",
  "Cross-Origin-Embedder-Policy": "require-corp",
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      manifest: {
        name: "Pas Foto",
        short_name: "Pas Foto",
        description:
          "Buat pas foto formal dengan latar biru, merah, atau hijau. Diproses di perangkat.",
        lang: "id",
        start_url: ".",
        scope: ".",
        display: "standalone",
        background_color: "#f4efe3",
        theme_color: "#f4efe3",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png" },
          {
            src: "icons/icon-maskable-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        cleanupOutdatedCaches: true,
        navigateFallback: "index.html",
        runtimeCaching: [
          {
            urlPattern: /\/models\/.*/,
            handler: "CacheFirst",
            options: {
              cacheName: "pasfoto-model",
              cacheableResponse: { statuses: [200] },
              expiration: { maxEntries: 40, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
  optimizeDeps: {
    include: ["@imgly/background-removal", "onnxruntime-web", "@mediapipe/tasks-vision"],
  },
  resolve: {
    alias: [
      {
        find: "onnxruntime-web/webgpu",
        replacement: fileURLToPath(new URL("./src/lib/onnx-webgpu-stub.ts", import.meta.url)),
      },
      { find: "@", replacement: fileURLToPath(new URL("./src", import.meta.url)) },
    ],
  },
  server: { headers: isolationHeaders },
  preview: { headers: isolationHeaders },
})
