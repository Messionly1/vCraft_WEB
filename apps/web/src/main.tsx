import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router-dom';
import './index.css';
import { router } from './router';
import { readPrefetched } from './shared/api/client';
import { AuthProvider } from './shared/auth/AuthProvider';
import { ConfirmProvider, ToastProvider } from './shared/ui';
import { demoPasswords } from './shared/demo/demoAccounts';

// Demo builds only (VITE_DEMO_PASSWORD set): the role switcher for the oral exam. Otherwise the chunk is never loaded.
const demo = demoPasswords(import.meta.env);
const DemoSwitcher = demo ? lazy(() => import('./shared/demo/DemoSwitcher')) : null;

const root = document.getElementById('root');
if (!root) throw new Error('Thiếu #root trong index.html');

void readPrefetched();

createRoot(root).render(
  <StrictMode>
    <AuthProvider>
      <ConfirmProvider>
        <ToastProvider>
          <RouterProvider router={router} />
          {DemoSwitcher && demo && (
            <Suspense fallback={null}>
              <DemoSwitcher passwords={demo} />
            </Suspense>
          )}
        </ToastProvider>
      </ConfirmProvider>
    </AuthProvider>
  </StrictMode>,
);
