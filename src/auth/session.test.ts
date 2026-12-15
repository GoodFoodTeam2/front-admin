import { makeToken } from '../test/auth';
import {
  canUseBackOffice,
  decodeJwtPayload,
  displayName,
  getSession,
  saveSession,
  sessionFromTokens,
  subscribeSession,
  userFromToken,
} from './session';

const FRANCHISE_PAYLOAD = {
  sub: '11111111-1111-4111-8111-111111111111',
  email: 'franchise@goodfood.local',
  given_name: 'Élodie',
  family_name: 'Dupré',
  role: 'Franchise',
  restaurant_id: '22222222-2222-4222-8222-222222222222',
};

describe('session', () => {
  it('lit la charge utile d’un jeton, accents compris', () => {
    expect(decodeJwtPayload(makeToken(FRANCHISE_PAYLOAD))).toMatchObject({
      given_name: 'Élodie',
    });
  });

  it('renvoie null pour un jeton illisible', () => {
    expect(decodeJwtPayload('pas-un-jeton')).toBeNull();
    expect(decodeJwtPayload('a.%%%.c')).toBeNull();
    expect(decodeJwtPayload(`a.${btoa('"texte"')}.c`)).toBeNull();
  });

  it('construit l’utilisateur avec son restaurant', () => {
    expect(userFromToken(makeToken(FRANCHISE_PAYLOAD))).toEqual({
      id: FRANCHISE_PAYLOAD.sub,
      email: FRANCHISE_PAYLOAD.email,
      firstName: 'Élodie',
      lastName: 'Dupré',
      role: 'Franchise',
      restaurantId: FRANCHISE_PAYLOAD.restaurant_id,
    });
  });

  it('refuse un jeton sans sujet ou avec un rôle inconnu', () => {
    expect(
      userFromToken(makeToken({ ...FRANCHISE_PAYLOAD, sub: undefined })),
    ).toBeNull();
    expect(
      userFromToken(makeToken({ ...FRANCHISE_PAYLOAD, role: 'Pirate' })),
    ).toBeNull();
    expect(userFromToken('illisible')).toBeNull();
  });

  it('crée une session depuis la réponse de connexion', () => {
    const session = sessionFromTokens({
      tokenType: 'Bearer',
      accessToken: makeToken({
        ...FRANCHISE_PAYLOAD,
        role: 'Admin',
        restaurant_id: undefined,
      }),
      accessTokenExpiresAtUtc: '2026-12-15T10:15:00Z',
      refreshToken: 'refresh',
      refreshTokenExpiresAtUtc: '2026-12-22T10:00:00Z',
    });
    expect(session?.user.role).toBe('Admin');
    expect(session?.user.restaurantId).toBeNull();
    expect(session?.accessTokenExpiresAt).toBe(
      Date.parse('2026-12-15T10:15:00Z'),
    );
    expect(
      sessionFromTokens({
        tokenType: 'Bearer',
        accessToken: 'illisible',
        accessTokenExpiresAtUtc: '',
        refreshToken: '',
        refreshTokenExpiresAtUtc: '',
      }),
    ).toBeNull();
  });

  it('réserve le back-office aux franchisés et administrateurs', () => {
    const user = userFromToken(makeToken(FRANCHISE_PAYLOAD))!;
    expect(canUseBackOffice(user)).toBe(true);
    expect(canUseBackOffice({ ...user, role: 'Admin' })).toBe(true);
    expect(canUseBackOffice({ ...user, role: 'Client' })).toBe(false);
    expect(canUseBackOffice({ ...user, role: 'Courier' })).toBe(false);
  });

  it('enregistre, relit et vide la session en prévenant les abonnés', () => {
    const listener = vi.fn();
    const unsubscribe = subscribeSession(listener);
    const session = sessionFromTokens({
      tokenType: 'Bearer',
      accessToken: makeToken(FRANCHISE_PAYLOAD),
      accessTokenExpiresAtUtc: '2026-12-15T10:15:00Z',
      refreshToken: 'refresh',
      refreshTokenExpiresAtUtc: '2026-12-22T10:00:00Z',
    });

    saveSession(session);
    expect(getSession()).toEqual(session);
    expect(listener).toHaveBeenLastCalledWith(session);

    saveSession(null);
    expect(getSession()).toBeNull();
    expect(listener).toHaveBeenLastCalledWith(null);

    unsubscribe();
    saveSession(session);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('ignore une session stockée corrompue', () => {
    localStorage.setItem('goodfood.back-office.session', '{oups');
    expect(getSession()).toBeNull();
    localStorage.setItem('goodfood.back-office.session', '{"accessToken":"a"}');
    expect(getSession()).toBeNull();
  });

  it('affiche le nom complet, ou l’e-mail à défaut', () => {
    const user = userFromToken(makeToken(FRANCHISE_PAYLOAD))!;
    expect(displayName(user)).toBe('Élodie Dupré');
    expect(displayName({ ...user, firstName: '', lastName: '' })).toBe(
      user.email,
    );
  });
});
