import { makeDelivery } from '../test/service';
import { courierSchema } from './forms';
import {
  canChangeCourier,
  contactName,
  needsCourier,
  nextStatuses,
  shortId,
} from './status';

describe('livraisons', () => {
  it.each([
    ['scheduled', ['preparing']],
    ['preparing', []],
    ['ready', ['in_delivery']],
    ['in_delivery', ['delivered', 'failed']],
    ['delivered', []],
  ] as const)('propose les statuts suivants depuis %s', (status, next) => {
    expect(nextStatuses({ status })).toEqual(next);
  });

  it('autorise le changement de livreur tant qu’il n’est pas parti', () => {
    expect(canChangeCourier({ status: 'ready' })).toBe(true);
    expect(canChangeCourier({ status: 'in_delivery' })).toBe(false);
  });

  it('exige un livreur pour partir', () => {
    expect(needsCourier({ courierId: null }, 'in_delivery')).toBe(true);
    expect(needsCourier({ courierId: 'c' }, 'in_delivery')).toBe(false);
    expect(needsCourier({ courierId: null }, 'preparing')).toBe(false);
  });

  it('formate le contact et l’identifiant', () => {
    expect(contactName(makeDelivery())).toBe('Léa Bernard');
    expect(shortId('0198f4c2-aaaa-bbbb')).toBe('0198f4c2');
  });

  it('valide l’identifiant du livreur', () => {
    expect(
      courierSchema.parse({
        courierId: ' 0198F4C2-1111-7000-8000-000000000001 ',
      }),
    ).toEqual({ courierId: '0198f4c2-1111-7000-8000-000000000001' });
    expect(
      courierSchema.safeParse({ courierId: 'livreur-1' }).error?.issues[0]
        .message,
    ).toBe('Identifiant de livreur invalide');
  });
});
