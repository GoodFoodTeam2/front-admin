import { screen } from '@testing-library/react';
import { renderRoute } from '../test/render';

describe('routeur', () => {
  it("affiche la page d'accueil sur /", () => {
    renderRoute('/');
    expect(
      screen.getByRole('heading', { name: 'GoodFood — Back-office' }),
    ).toBeInTheDocument();
  });

  it('affiche la page introuvable sur une URL inconnue', () => {
    renderRoute('/nimporte-quoi');
    expect(
      screen.getByRole('heading', { name: 'Page introuvable' }),
    ).toBeInTheDocument();
  });
});
