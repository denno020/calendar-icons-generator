import '@/styles/globals.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// STUB(WS4): the landing page is prerendered by build/static-pages-plugin.ts (ADR-002) and hydrated here with
// hydrateRoot. Until then this placeholder renders on the client only.
const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <h1>Calendar Icons Generator</h1>
    </StrictMode>
  );
}
