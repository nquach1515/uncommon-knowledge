import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/tiny5/latin-400.css';
import { App } from './ui/App';
import { installTextures } from './ui/textures';
import './ui/styles.css';

installTextures();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
