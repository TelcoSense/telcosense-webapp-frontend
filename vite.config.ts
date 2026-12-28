import { readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  server: {
    host: '127.0.0.1',
    port: 3001,
    strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:5001' },
  },
  plugins: [
    vue(),
    tailwindcss(),
    {
      name: 'design-font-licenses',
      generateBundle() {
        for (const name of ['Inter', 'ChivoMono']) {
          const fileName = 'assets/' + name + '-LICENSE.txt'
          const source = readFileSync('node_modules/@telcosense/design/' + fileName)
          this.emitFile({ type: 'asset', fileName, source })
        }
      },
    },
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
})
