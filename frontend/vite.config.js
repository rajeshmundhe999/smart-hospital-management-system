import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/auth': 'http://localhost:5000',
      '/appointments': 'http://localhost:5000',
      '/patients': 'http://localhost:5000',
      '/queue': 'http://localhost:5000',
      '/symptom-score': 'http://localhost:5000',
      '/admin': 'http://localhost:5000',
    },
  },
})
