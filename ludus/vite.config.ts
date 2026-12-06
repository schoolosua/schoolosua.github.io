import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base має відповідати шляху, за яким модуль лежить на GitHub Pages.
// Ludus публікується у /ludus/ поруч із /chronos/.
export default defineConfig({
  plugins: [react()],
  base: '/ludus/',
})
