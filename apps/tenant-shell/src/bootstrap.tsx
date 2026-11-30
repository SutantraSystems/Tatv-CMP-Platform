import { BRAND } from '@tatv/design-system';
import { initI18n } from '@tatv/i18n';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { translations } from './i18n';

initI18n({ shell: translations });
document.title = BRAND.productName;

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
