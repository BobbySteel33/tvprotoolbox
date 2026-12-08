import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

function classicSingleFileHtml(): Plugin {
  return {
    name: 'classic-single-file-html',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const htmlAsset = bundle['index.html']
        if (!htmlAsset || htmlAsset.type !== 'asset' || typeof htmlAsset.source !== 'string') {
          return
        }
        let out = htmlAsset.source.replace(
          /<style\s+rel="stylesheet"\s+crossorigin>/gi,
          '<style>',
        )
        const scriptMatch = out.match(/<script\s+type="module"[^>]*>([\s\S]*?)<\/script>/i)
        if (scriptMatch && scriptMatch[1].trim().length > 0) {
          const scriptBody = scriptMatch[1].trim()
          out = out.replace(scriptMatch[0], '')
          out = out.replace(
            '</body>',
            () => `  <script>(function(){"use strict";${scriptBody}})();</script>\n  </body>`,
          )
        }
        htmlAsset.source = out
      },
    },
  }
}

export default defineConfig({
  base: './',
  plugins: [
    react(),
    viteSingleFile({ removeViteModuleLoader: true }),
    classicSingleFileHtml(),
  ],
  build: {
    target: 'es2019',
    modulePreload: false,
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
  },
})
