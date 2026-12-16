/* global process */
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  define: {
    __VITE_MAPBOX_API_KEY__: JSON.stringify(process.env.VITE_MAPBOX_API_KEY),
  },
})
