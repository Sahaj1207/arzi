import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
// Mukta (Ek Type): one family drawn for Devanagari and Latin together.
// Only two weights (regular and semibold, the whole type scale), so few files load.
// Each file is split by script (unicode-range): Devanagari files load only when
// Devanagari text is on screen.
import '@fontsource/mukta/400.css';
import '@fontsource/mukta/600.css';
// Telugu script (Mukta has no Telugu glyphs; the browser falls back per character).
import '@fontsource/noto-sans-telugu/400.css';
import '@fontsource/noto-sans-telugu/700.css';
// The "Ink" look: Instrument Sans for English, Instrument Serif for the notice text.
import '@fontsource/instrument-sans/400.css';
import '@fontsource/instrument-sans/500.css';
import '@fontsource/instrument-sans/600.css';
import '@fontsource/instrument-serif/400.css';
import './styles.css';
import './ink.css';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
