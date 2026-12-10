import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      // Δύο σελίδες: η αρχική (landing) στο "/" και η εφαρμογή στο "/app/".
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        app: fileURLToPath(new URL('./app/index.html', import.meta.url)),
        privacy: fileURLToPath(new URL('./privacy/index.html', import.meta.url)),
        pricing: fileURLToPath(new URL('./pricing/index.html', import.meta.url))
      },
    },
  },
  server: {
    port: 5173,
    // Οι κλήσεις προς /api προωθούνται στο backend, χωρίς προβλήματα CORS/https.
    proxy: {
      '/api': {
                target: 'http://localhost:5008',
        // false: το backend βλέπει ότι ο browser είναι στο localhost:5173.
        // Χρειάζεται για τη σύνδεση με Google (η διεύθυνση επιστροφής πρέπει να είναι η 5173).
        changeOrigin: false,
      },
    },
  },
})