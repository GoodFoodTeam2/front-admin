/**
 * Erreur d'un appel à l'API, avec un message affichable en français.
 *
 * Formats de corps reconnus : erreurs NestJS (`{ statusCode, message, error }`, `message`
 * chaîne ou liste), ProblemDetails ASP.NET (`{ title, detail, errors }`), erreurs de Kong
 * (`{ message, request_id }`) et du Reporting / de la Livraison (`{ message }` ou `{ error }`).
 */
export class ApiError extends Error {
  readonly status: number;
  /** Référence de la requête dans les journaux de Kong (`X-Kong-Request-Id`). */
  readonly requestId: string | null;
  /** Secondes à attendre après un `429`. */
  readonly retryAfter: number | null;
  /** Détails de validation, un message par entrée. */
  readonly details: string[];
  readonly body: unknown;

  constructor(
    message: string,
    options: {
      status: number;
      requestId?: string | null;
      retryAfter?: number | null;
      details?: string[];
      body?: unknown;
    },
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status;
    this.requestId = options.requestId ?? null;
    this.retryAfter = options.retryAfter ?? null;
    this.details = options.details ?? [];
    this.body = options.body;
  }

  static network(): ApiError {
    return new ApiError(
      'Impossible de joindre le serveur. Vérifiez votre connexion ou que l’API est démarrée.',
      { status: 0 },
    );
  }

  static fromResponse(response: Response, body: unknown): ApiError {
    const requestId =
      response.headers.get('X-Kong-Request-Id') ??
      readString(body, 'request_id') ??
      null;
    const retryAfterHeader = Number(response.headers.get('Retry-After'));
    const retryAfter =
      Number.isFinite(retryAfterHeader) && retryAfterHeader > 0
        ? retryAfterHeader
        : null;
    const details = extractDetails(body);
    const message = messageFor(response.status, body, details, retryAfter);
    return new ApiError(message, {
      status: response.status,
      requestId,
      retryAfter,
      details,
      body,
    });
  }
}

function readString(body: unknown, key: string): string | undefined {
  if (body && typeof body === 'object' && key in body) {
    const value = (body as Record<string, unknown>)[key];
    return typeof value === 'string' ? value : undefined;
  }
  return undefined;
}

function extractDetails(body: unknown): string[] {
  if (!body || typeof body !== 'object') return [];
  const record = body as Record<string, unknown>;
  if (Array.isArray(record.message)) {
    return record.message.filter(
      (item): item is string => typeof item === 'string',
    );
  }
  if (record.errors && typeof record.errors === 'object') {
    return Object.values(record.errors as Record<string, unknown>)
      .flat()
      .filter((item): item is string => typeof item === 'string');
  }
  return [];
}

/** Message renvoyé par le service, s'il est destiné à l'utilisateur. */
function serviceMessage(body: unknown): string | undefined {
  if (typeof body === 'string' && body.length < 300) return body || undefined;
  return (
    readString(body, 'detail') ??
    readString(body, 'message') ??
    readString(body, 'error')
  );
}

/** Messages techniques de Kong, remplacés par un texte compréhensible. */
const KONG_MESSAGES = new Set([
  'Unauthorized',
  'Forbidden',
  'Invalid signature',
  'Invalid audience',
  'no Route matched with those values',
  'API rate limit exceeded',
  'The upstream server is timing out',
  'name resolution failed',
  'failure to get a peer from the ring-balancer',
]);

function messageFor(
  status: number,
  body: unknown,
  details: string[],
  retryAfter: number | null,
): string {
  const fromService = serviceMessage(body);
  const useful =
    fromService && !KONG_MESSAGES.has(fromService) ? fromService : undefined;

  switch (true) {
    case status === 401:
      return useful ?? 'Session expirée : reconnectez-vous.';
    case status === 403:
      return 'Accès refusé : votre rôle ne permet pas cette action.';
    case status === 429:
      return retryAfter
        ? `Trop de tentatives, réessayez dans ${retryAfter} s.`
        : 'Trop de tentatives, réessayez dans quelques instants.';
    case status === 502 || status === 503 || status === 504:
      return 'Service momentanément indisponible. Réessayez dans quelques instants.';
    case status >= 500:
      return 'Erreur du serveur. Réessayez plus tard.';
    case details.length > 0:
      return details.join(' ');
    default:
      return useful ?? 'La requête a été refusée.';
  }
}

/** Message d'erreur affichable, quelle que soit l'erreur. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    return error.requestId
      ? `${error.message} (référence : ${error.requestId})`
      : error.message;
  }
  if (error instanceof Error) return error.message;
  return 'Une erreur inattendue est survenue.';
}
