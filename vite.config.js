import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Ruta base para GitHub Pages: https://TU-USUARIO.github.io/rifa-2027/
// Si publicas con otro nombre de repositorio, cambia esta constante.
const BASE = '/rifa-2027/'

export default defineConfig({
  base: BASE,
  plugins: [react(), tailwindcss()],
})
