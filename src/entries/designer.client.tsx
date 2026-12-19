import '@/styles/globals.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// STUB(WS5a): the designer bootstrap (04 §4.1, features/designer-shell/bootstrap.ts) replaces this placeholder.
const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <h1>Calendar Icons Generator: designer</h1>
    </StrictMode>
  );
}
