import { check } from 'k6';
import { Counter } from 'k6/metrics';

/** Réponses 5xx : une seule suffit à faire échouer le test. */
export const serverErrors = new Counter('server_errors');
/** Réponses 429 de Kong : attendues seulement dans le test des limites. */
export const rateLimited = new Counter('rate_limited');

/** Vérifie une lecture : 200 et un corps JSON. */
export function expectOk(response, label) {
  if (response.status >= 500) serverErrors.add(1, { name: label });
  if (response.status === 429) rateLimited.add(1, { name: label });
  return check(
    response,
    {
      [`${label} : 200`]: (r) => r.status === 200,
      [`${label} : JSON`]: (r) =>
        (r.headers['Content-Type'] || '').includes('application/json'),
    },
    { name: label },
  );
}

/** Seuils communs : erreurs, latence perçue par l'écran, absence de 5xx. */
export const THRESHOLDS = {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<800', 'p(99)<2000'],
  checks: ['rate>0.99'],
  server_errors: ['count==0'],
  // Un écran complet (tous ses appels en parallèle) doit s'afficher en moins d'une seconde.
  'page_duration{page:dashboard}': ['p(95)<1000'],
  'page_duration{page:kitchen}': ['p(95)<1000'],
  'page_duration{page:deliveries}': ['p(95)<1000'],
  'page_duration{page:stocks}': ['p(95)<1000'],
  'page_duration{page:menu}': ['p(95)<1000'],
  'page_duration{page:statistics}': ['p(95)<1500'],
};
