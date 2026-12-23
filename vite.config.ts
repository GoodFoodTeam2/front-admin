/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

/** Préfixes des microservices derrière l'API Gateway (Kong). */
const SERVICE_PREFIXES = [
  '/auth',
  '/catalogue',
  '/order',
  '/delivery',
  '/reporting',
];

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_API_PROXY_TARGET || 'http://localhost:8000';

  return {
    plugins: [react()],
    server: {
      port: 5173,
      // Appels relatifs (/catalogue/v1/...) relayés vers Kong : pas de CORS en développement.
      proxy: Object.fromEntries(
        SERVICE_PREFIXES.map((prefix) => [
          `${prefix}/`,
          { target, changeOrigin: true },
        ]),
      ),
    },
    test: {
      environment: 'jsdom',
      globals: true,
      include: ['src/**/*.test.{ts,tsx}'],
      setupFiles: ['./src/test/setup.ts'],
      // Parcours d'interface (tiroirs, formulaires) lents sous instrumentation de couverture
      testTimeout: process.env.CI ? 60_000 : 25_000,
      css: true,
      coverage: {
        provider: 'v8',
        include: ['src/**/*.{ts,tsx}'],
        exclude: [
          'src/api/schema/**',
          'src/**/*.d.ts',
          'src/**/*.test.{ts,tsx}',
          'src/test/**',
          'src/main.tsx',
        ],
        thresholds: Object.fromEntries(
          [
            'api',
            'auth',
            'catalogue',
            'deliveries',
            'orders',
            'restaurants',
            'supplies',
          ].map((folder) => [`src/${folder}/**`, { lines: 80, branches: 80 }]),
        ),
      },
    },
  };
});
