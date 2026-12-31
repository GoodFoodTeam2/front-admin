import { screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { signIn } from '../test/auth';
import { TestProviders } from '../test/TestProviders';
import { render } from '@testing-library/react';
import { RequireRole } from './guards';

function renderGuarded() {
  const router = createMemoryRouter([
    {
      path: '/',
      element: <RequireRole roles={['Admin']} />,
      children: [{ index: true, element: <p>Réservé aux administrateurs</p> }],
    },
  ]);
  render(
    <TestProviders>
      <RouterProvider router={router} />
    </TestProviders>,
  );
}

describe('RequireRole', () => {
  it('affiche la page aux rôles autorisés', () => {
    signIn('Admin');
    renderGuarded();
    expect(screen.getByText('Réservé aux administrateurs')).toBeInTheDocument();
  });

  it('refuse les autres rôles', () => {
    signIn('Franchise');
    renderGuarded();
    expect(
      screen.getByRole('heading', { name: 'Accès refusé' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Retour au tableau de bord' }),
    ).toBeInTheDocument();
    expect(
      screen.queryByText('Réservé aux administrateurs'),
    ).not.toBeInTheDocument();
  });
});
