import { defineConfig } from 'vite'
import preact from '@preact/preset-vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [preact()],
  // .glb is bundled as an asset URL via the `?url` import suffix.
  assetsInclude: ['**/*.glb'],
})
