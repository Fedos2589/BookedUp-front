import { mkdirSync, writeFileSync } from 'node:fs'
import { relative } from 'node:path'

import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'
import { VitePWA } from 'vite-plugin-pwa'
import svgr from 'vite-plugin-svgr'

export default defineConfig(({ mode }) => {
  // .env files too: Vite puts only VITE_* into the app, not into this config's
  // process.env. The prefix '' reads every variable, for this file only.
  const env = loadEnv(mode, process.cwd(), '')

  return {
    resolve: {
      // @/… is src/: Vite reads it from tsconfig.app.json "paths", the one
      // place it is defined (oxlint forbids relative imports across folders).
      tsconfigPaths: true,
    },
    plugins: [
      react(),
      // What each chunk holds, for scripts/check-book-chunk.mjs: a module
      // Rollup merged into a shared chunk has no manifest key of its own, so the
      // build manifest cannot show a cabinet page leaking into /book. Written
      // outside dist/, so it is not deployed.
      {
        name: 'chunk-modules',
        apply: 'build',
        generateBundle(_, bundle) {
          const root = process.cwd()
          const chunks: Record<string, unknown> = {}
          for (const chunk of Object.values(bundle)) {
            if (chunk.type !== 'chunk') continue
            chunks[chunk.fileName] = {
              isEntry: chunk.isEntry,
              facade: chunk.facadeModuleId
                ? relative(root, chunk.facadeModuleId)
                : undefined,
              imports: chunk.imports,
              css: [...(chunk.viteMetadata?.importedCss ?? [])],
              modules: chunk.moduleIds
                .map((id) => relative(root, id.split('?')[0]))
                // The app's own modules, and `marked`: the legal pages' renderer,
                // which check:chunks keeps off the booking page.
                .filter(
                  (id) =>
                    id.startsWith('src/') ||
                    id.startsWith('node_modules/marked/'),
                ),
            }
          }
          mkdirSync('node_modules/.cache', { recursive: true })
          writeFileSync(
            'node_modules/.cache/book-chunks.json',
            JSON.stringify(chunks),
          )
        },
      },
      // TedUI imports `.svg` as React components without the `?react` suffix.
      svgr({ include: '**/*.svg', svgrOptions: { exportType: 'default' } }),
      // Installable app (E20): manifest + a service worker for the app shell.
      VitePWA({
        // The app decides when a new version takes over (src/pwa/
        // updatePolicy.ts): never in front of the user or over typed input.
        registerType: 'prompt',
        // src/pwa/registerAppUpdates.ts registers it (virtual:pwa-register).
        injectRegister: false,
        // globPatterns below already precaches every icon; listing them again
        // (includeAssets, the manifest's icons) only duplicated the entries.
        includeManifestIcons: false,
        manifest: {
          name: 'BookedUp',
          short_name: 'BookedUp',
          description: 'Bookings, schedule and clients of your business',
          // Pinned to the identity the app had when start_url was '/': without
          // an id the browser derives it from start_url, so moving start_url
          // would make installed apps a different app.
          id: '/',
          start_url: '/today',
          scope: '/',
          display: 'standalone',
          // Raw values: a manifest can't read CSS tokens. White = the app's
          // background (--color-bw-white), so the splash and bars match it.
          background_color: '#ffffff',
          theme_color: '#ffffff',
          icons: [
            { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
            {
              src: 'pwa-maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // The shell (JS, CSS, HTML, icons, the Montserrat files) is
          // precached; navigations fall back to index.html offline.
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          navigateFallback: '/index.html',
          // Never the API: its answers are per account and must be fresh.
          navigateFallbackDenylist: [/^\/api(\/|$)/],
          // Web Push handlers (public/push-sw.js), imported by the worker; the glob
          // above precaches the file too, which is harmless.
          importScripts: ['push-sw.js'],
        },
      }),
    ],
    server: {
      // ted-ui sits in node_modules, which Vite does not watch: after an
      // `npm install` of a new kit version a running dev server would go on
      // serving the old styles until restarted.
      watch: { ignored: ['!**/node_modules/ted-ui/**'] },
      proxy: {
        // The API on the app's own origin: the back's CSRF check refuses writes from
        // any other. No `changeOrigin`: it would rewrite Host, and from a phone on the
        // LAN (no Sec-Fetch-Site over plain HTTP) the back compares Origin with Host,
        // so every POST would get 403.
        '/api': {
          target: env.API_PROXY_TARGET || 'http://localhost:3000',
          rewrite: (path) => path.replace(/^\/api(?=\/|$)/, ''),
        },
      },
    },
    optimizeDeps: {
      // TedUI ships .tsx sources: Vite compiles it like app code instead of pre-bundling it.
      exclude: ['ted-ui'],
      // Excluding it also skips scanning its imports, so CommonJS packages it uses reach the
      // browser raw ("does not provide an export named 'default'"). List every package the kit
      // imports; update this list when bumping TedUI (`e2e/smoke.spec.ts` catches a miss).
      include: [
        'ted-ui > classnames',
        'ted-ui > @remixicon/react',
        'ted-ui > react-hot-toast',
        'ted-ui > react-phone-number-input',
        'ted-ui > libphonenumber-js/min',
        ...[
          'button',
          'checkbox',
          'combobox',
          'dialog',
          'popover',
          'radio',
          'radio-group',
          'switch',
          'tabs',
          'tooltip',
        ].map((part) => `ted-ui > @base-ui/react/${part}`),
        // DatePicker: dayjs is the app's own dependency (TedUI's optional peer).
        'dayjs',
        'dayjs/plugin/customParseFormat',
        'dayjs/plugin/localizedFormat',
        // src/dates.ts: dates in the business's time zone.
        'dayjs/plugin/utc',
        'dayjs/plugin/timezone',
        ...['de', 'es', 'fr', 'id', 'it', 'pl', 'pt', 'ru', 'tr'].map(
          (locale) => `dayjs/locale/${locale}`,
        ),
      ],
    },
    test: {
      environment: 'happy-dom',
      setupFiles: ['src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    },
  }
})
