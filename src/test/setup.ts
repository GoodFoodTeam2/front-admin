import '@testing-library/jest-dom/vitest';
import { notifications } from '@mantine/notifications';
import { cleanup, configure } from '@testing-library/react';
import { afterEach, vi } from 'vitest';
import { saveSession } from '../auth/session';

configure({ asyncUtilTimeout: 15_000 });

afterEach(() => {
  cleanup();
  // La file des notifications est globale : elle ne doit pas déborder d'un test à l'autre.
  notifications.clean();
  saveSession(null);
  localStorage.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// jsdom n'implémente pas matchMedia ni ResizeObserver, utilisés par Mantine.
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
window.ResizeObserver = ResizeObserverStub;

// Utilisé par les listes déroulantes de Mantine (Combobox)
Element.prototype.scrollIntoView = () => {};

// Utilisé par les zones de texte extensibles de Mantine (Textarea autosize)
if (!document.fonts) {
  Object.defineProperty(document, 'fonts', {
    value: { addEventListener: () => {}, removeEventListener: () => {} },
  });
}
