import React from 'react';
import { createRoot } from 'react-dom/client';

// Create a container for our extension
const container = document.createElement('div');
container.id = 'minimal-notes-extension-root';
document.body.appendChild(container);

// Create Shadow DOM to isolate styles
const shadowRoot = container.attachShadow({ mode: 'open' });

// Create a slot for styles
const styleSlot = document.createElement('style');
shadowRoot.appendChild(styleSlot);

// Inject Tailwind styles
// We need to fetch the compiled CSS path that Vite generates
// Since we imported '../index.css' at the top, CRXJS/Vite should handle the injection into the page
// BUT for Shadow DOM we need to manually move relevant styles or use ?inline.
// Given CRXJS complexity with HMR, a simpler approach for now is importing it
// and letting Vite inject it into the head, but that bleeds into the page.
// Strictly for Shadow DOM, we want: import styles from '../index.css?inline'
import styles from '../index.css?inline';
styleSlot.textContent = styles;

// Render the App
const rootElement = document.createElement('div');
rootElement.classList.add('antialiased', 'font-sans'); // Add some base tailwind classes
shadowRoot.appendChild(rootElement);

const root = createRoot(rootElement);

import App from './App';
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
