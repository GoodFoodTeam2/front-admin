import { ApiError, errorMessage } from './errors';

function response(status: number, headers: Record<string, string> = {}) {
  return new Response(null, { status, headers });
}

describe('ApiError', () => {
  it('reprend le message métier d’un service NestJS', () => {
    const error = ApiError.fromResponse(response(422), {
      statusCode: 422,
      message: 'Montant minimal de commande non atteint',
      error: 'Unprocessable Entity',
    });
    expect(error.message).toBe('Montant minimal de commande non atteint');
    expect(error.status).toBe(422);
  });

  it('assemble les erreurs de validation (NestJS et ASP.NET)', () => {
    expect(
      ApiError.fromResponse(response(400), {
        message: ['nom requis', 'prix invalide'],
      }).message,
    ).toBe('nom requis prix invalide');
    expect(
      ApiError.fromResponse(response(400), {
        title: 'One or more validation errors occurred.',
        errors: { Email: ['E-mail invalide'], Password: ['Trop court'] },
      }).details,
    ).toEqual(['E-mail invalide', 'Trop court']);
  });

  it('utilise le détail d’un ProblemDetails', () => {
    expect(
      ApiError.fromResponse(response(401), {
        title: 'Authentification refusée',
        detail: 'Identifiants invalides.',
      }).message,
    ).toBe('Identifiants invalides.');
  });

  it('traduit les erreurs de Kong et garde la référence de la requête', () => {
    const forbidden = ApiError.fromResponse(
      response(403, { 'X-Kong-Request-Id': 'abc123' }),
      {
        message: 'Forbidden',
      },
    );
    expect(forbidden.message).toBe(
      'Accès refusé : votre rôle ne permet pas cette action.',
    );
    expect(errorMessage(forbidden)).toBe(
      'Accès refusé : votre rôle ne permet pas cette action. (référence : abc123)',
    );

    expect(
      ApiError.fromResponse(response(401), { message: 'Unauthorized' }).message,
    ).toBe('Session expirée : reconnectez-vous.');
    expect(
      ApiError.fromResponse(response(404), {
        message: 'no Route matched with those values',
      }).message,
    ).toBe('La requête a été refusée.');
  });

  it('indique le délai d’attente d’un 429', () => {
    const limited = ApiError.fromResponse(
      response(429, { 'Retry-After': '42' }),
      {
        message: 'API rate limit exceeded',
        request_id: 'xyz',
      },
    );
    expect(limited.message).toBe('Trop de tentatives, réessayez dans 42 s.');
    expect(limited.retryAfter).toBe(42);
    expect(limited.requestId).toBe('xyz');
    expect(ApiError.fromResponse(response(429), undefined).message).toMatch(
      /quelques instants/,
    );
  });

  it('signale un service indisponible ou en erreur', () => {
    for (const status of [502, 503, 504]) {
      expect(
        ApiError.fromResponse(response(status), undefined).message,
      ).toMatch(/momentanément indisponible/);
    }
    expect(ApiError.fromResponse(response(500), 'boom').message).toBe(
      'Erreur du serveur. Réessayez plus tard.',
    );
  });

  it('accepte un corps texte ou le champ error', () => {
    expect(
      ApiError.fromResponse(response(400), 'Paramètre invalide').message,
    ).toBe('Paramètre invalide');
    expect(
      ApiError.fromResponse(response(404), { error: 'Livraison introuvable' })
        .message,
    ).toBe('Livraison introuvable');
  });

  it('donne un message pour toute erreur', () => {
    expect(errorMessage(ApiError.network())).toMatch(
      /Impossible de joindre le serveur/,
    );
    expect(errorMessage(new Error('Oups'))).toBe('Oups');
    expect(errorMessage('???')).toBe('Une erreur inattendue est survenue.');
  });
});
