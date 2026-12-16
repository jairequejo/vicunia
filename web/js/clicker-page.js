/**
 * Página directa del diseñador de clickers 3D (`clicker.html`).
 * Arranca la barra superior y el configurador 3D sin pasos previos.
 */
import { initSite } from './site.js';
import { initClicker } from './portada/clicker.js';

function init() {
  initSite();
  initClicker();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}
