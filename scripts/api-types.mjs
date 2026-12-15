#!/usr/bin/env node
// Génère les types TypeScript de chaque microservice depuis son Swagger (openapi-typescript).
//
// Les documents OpenAPI sont lus sur le réseau Docker de l'environnement local
// (npm run stack:up) : certains ne sont pas exposés par Kong sans jeton. Un conteneur curl
// éphémère les récupère, puis openapi-typescript écrit src/api/schema/<service>.d.ts.
//
// Usage : npm run api:types            (tous les services)
//         npm run api:types -- order   (un seul)

import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import openapiTS, { astToString } from 'openapi-typescript';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT_DIR = join(ROOT, 'src', 'api', 'schema');
const NETWORK = process.env.STACK_NETWORK ?? 'goodfood-local_default';

const SPECS = {
  auth: 'http://auth:8080/swagger/v1/swagger.json',
  catalogue: 'http://catalogue:3000/docs-json',
  order: 'http://order:3000/docs-json',
  delivery: 'http://delivery:3002/docs-json',
  reporting: 'http://reporting:8080/docs/v1/openapi.json',
};

function fetchSpec(url) {
  const output = execFileSync(
    'docker',
    [
      'run',
      '--rm',
      '--network',
      NETWORK,
      'curlimages/curl:8.17.0',
      '-fsS',
      url,
    ],
    { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 },
  );
  return JSON.parse(output);
}

const requested = process.argv.slice(2);
const services = requested.length > 0 ? requested : Object.keys(SPECS);
mkdirSync(OUTPUT_DIR, { recursive: true });

for (const service of services) {
  const url = SPECS[service];
  if (!url) {
    console.error(
      `Service inconnu : ${service} (${Object.keys(SPECS).join(', ')})`,
    );
    process.exit(1);
  }
  const ast = await openapiTS(fetchSpec(url));
  const header = `// Généré par npm run api:types depuis ${url}. Ne pas modifier à la main.\n\n`;
  writeFileSync(join(OUTPUT_DIR, `${service}.d.ts`), header + astToString(ast));
  console.log(`✓ src/api/schema/${service}.d.ts`);
}
