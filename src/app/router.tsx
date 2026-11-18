import { createBrowserRouter } from 'react-router';
import { HomePage } from './HomePage';
import { NotFoundPage } from './NotFoundPage';

export const routes = [
  { path: '/', element: <HomePage /> },
  { path: '*', element: <NotFoundPage /> },
];

export const router = createBrowserRouter(routes);
