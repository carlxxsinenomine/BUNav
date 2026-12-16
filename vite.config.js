/* global process */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  define: {
    __VITE_MAPBOX_API_KEY__: JSON.stringify(process.env.VITE_MAPBOX_API_KEY),
  },
  build: {
    // mapbox-gl ships as a single ~1.7 MB minified bundle and the map is the
    // app's main screen, so splitting it would not reduce the initial download
    // (and splitting Turf's CommonJS proxies creates circular chunks).
    // Raise Vite's advisory limit above the actual bundle size instead.
    chunkSizeWarningLimit: 2100,
  },
})
