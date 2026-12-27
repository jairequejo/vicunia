import { agregarAlPedido } from './js/pedido.js?v=1';
import { FILAMENTS, capColor, colorEmoji, inkFor, isValidColor, loadPalette, colorReference } from './js/clicker/palette.js?v=12';
import { COLORES_NOMBRE, generoDe } from './js/nombre-colores.js?v=1';
import { cargaEstudio } from './js/studio/carga-estudio.js?v=1';
import { resolveInitialName, saveClientName, sanitizeClientName } from './js/shared-name.js?v=2';

const VICUNIA_WHATSAPP = '51907677175';
const TINTA_NEGRA = inkFor('#FFFFFF');

const PIECE_META = {
  lapiz: {
    title: 'Nombre 3D para Lápiz',
    emoji: '✏️',
    note: 'Pasador para lápiz · Letras en mayúscula',
    primaryLabel: 'Cara frontal del nombre',
    secondaryLabel: 'Cuerpo / parte trasera',
    defaultPrimary: 'fucsia',
    defaultSecondary: 'blanco',
    twoToneDefault: true,
    allowSingleTone: true,
  },
  llavero: {
    title: 'Llavero 3D con Sombra',
    emoji: '🔑',
    note: 'Mayúsculas y minúsculas · Fondo sombra + ojal',
    primaryLabel: 'Color del nombre (relieve)',
    secondaryLabel: 'Color del fondo (sombra)',
    defaultPrimary: 'blanco',
    defaultSecondary: 'fucsia',
    twoToneDefault: true,
    allowSingleTone: false,
  },
  esfera: {
    title: 'Bola de Nieve 3D con Nombre',
    emoji: '❄️',
    note: 'Aro 80 mm + 4 copos + ojal colgante',
    primaryLabel: 'Color del aro y copos',
    secondaryLabel: 'Realce del nombre y borde',
    defaultPrimary: 'rojo',
    defaultSecondary: 'blanco',
    twoToneDefault: true,
    allowSingleTone: true,
  },
};

function resolveInitialPiece() {
  const tipo = new URLSearchParams(window.location.search).get('tipo') || 'llavero';
  return PIECE_META[tipo] ? tipo : 'llavero';
}

const initialPiece = resolveInitialPiece();
const initialMeta = PIECE_META[initialPiece];
const initialName = resolveInitialName('VICUNIA');

const state = {
  piece: initialPiece,
  name: initialName,
  primaryId: initialMeta.defaultPrimary,
  secondaryId: initialMeta.defaultSecondary,
  twoTone: initialMeta.twoToneDefault,
  showPen: true,
  tube: false,
  autoRotate: false,
  camView: 'iso',
  customTextInk: false,
};

/** Colores de arranque según el nombre. `sugeridos` guarda los últimos puestos: si ya no coinciden, el cliente eligió. */
let sugeridos = null;
function colorPorNombre(forzar = false) {
  if (!forzar && (!sugeridos || sugeridos[0] !== state.primaryId || sugeridos[1] !== state.secondaryId)) return;
  const hay = (lista) => lista.split(' ').find((id) => FILAMENTS.some((f) => f.id === id));
  const [a, b] = COLORES_NOMBRE[generoDe(state.name)].map(hay);
  if (!a || !b) return;
  state.primaryId = a; state.secondaryId = b; state.customTextInk = true; sugeridos = [a, b];
}

const navToggle = document.getElementById('navToggle');
const mainNav = document.getElementById('mainNav');
if (navToggle && mainNav) {
  navToggle.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    navToggle.setAttribute('aria-expanded', String(open));
  });
  mainNav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => mainNav.classList.remove('open')));
}

const canvas = document.getElementById('multiCanvas3d');
const molde = (datos) => window.VicuniaCarga?.pon(datos);
const stageSummary = document.getElementById('multiStageSummary');
const headingEl = document.getElementById('multiHeading');
const noteEl = document.getElementById('multiPieceNote');
const nameInput = document.getElementById('multiNameInput');
const nameCount = document.getElementById('multiNameCount');
const pieceTabs = document.querySelectorAll('[data-piece]');
const camPills = document.querySelectorAll('[data-cam-view]');
const modeOptionsEl = document.getElementById('multiModeOptions');
const toneSwitchEl = document.getElementById('multiToneSwitch');
const oneColorBtn = document.getElementById('multiOneColorBtn');
const twoColorBtn = document.getElementById('multiTwoColorBtn');
const pencilChecksEl = document.getElementById('multiPencilChecks');
const showPenCheck = document.getElementById('multiShowPenCheck');
const tubeCheck = document.getElementById('multiTubeCheck');
const primaryLabelEl = document.getElementById('multiPrimaryLabel');
const primaryNameEl = document.getElementById('multiPrimaryName');
const primarySwatchesEl = document.getElementById('multiPrimarySwatches');
const secondaryBlockEl = document.getElementById('multiSecondaryBlock');
const secondaryLabelEl = document.getElementById('multiSecondaryLabel');
const secondaryNameEl = document.getElementById('multiSecondaryName');
const secondarySwatchesEl = document.getElementById('multiSecondarySwatches');
const randomBtn = document.getElementById('multiRandomBtn');
const spinBtn = document.getElementById('multiSpinBtn');
const shotBtn = document.getElementById('multiShotBtn');
const waBtn = document.getElementById('multiWaBtn');
const shareBtn = document.getElementById('multiShareBtn');
const backClickerLink = document.getElementById('multiBackClickerLink');
const navBackClicker = document.getElementById('navBackClicker');
const feedbackEl = document.getElementById('multiFeedback');

let preview = null;

function buildShareUrl() {
  const url = new URL(window.location.href);
  url.pathname = url.pathname.replace(/\/index\.html$/i, '/').replace(/\.html$/i, '');
  url.search = '';
  url.searchParams.set('tipo', state.piece);
  url.searchParams.set('name', state.name || 'VICUNIA');
  url.searchParams.set('c1', state.primaryId);
  if (state.twoTone || state.piece === 'llavero') {
    url.searchParams.set('c2', state.secondaryId);
  }
  return url.toString();
}

function buildWhatsAppHref() {
  const meta = PIECE_META[state.piece];
  const c1 = colorReference(capColor(state.primaryId));
  const c2 = colorReference(capColor(state.secondaryId));
  const lines = [
    '✨ ¡Hola VICUNIA! Diseñé esta pieza en el Estudio 3D:',
    '',
    `${meta.emoji} *Producto:* ${meta.title}`,
    `🏷️ *Nombre:* ${state.name || 'VICUNIA'}`,
    `🎨 *${meta.primaryLabel}:* ${c1}`,
    state.twoTone || state.piece === 'llavero'
      ? `🎨 *${meta.secondaryLabel}:* ${c2}`
      : '🎨 *Acabado:* 1 solo color',
    state.piece === 'lapiz' && state.tube ? '🛠️ *Extra:* Con tubo de refuerzo' : null,
    '',
    `🔗 *Ver mi diseño:* ${buildShareUrl()}`,
  ].filter((x) => x !== null);
  return `https://wa.me/${VICUNIA_WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`;
}

document.getElementById('multiAddBtn')?.addEventListener('click', () => {
  const meta = PIECE_META[state.piece], primary = capColor(state.primaryId), secondary = capColor(state.secondaryId);
  const two = state.twoTone || state.piece === 'llavero';
  agregarAlPedido({
    producto: meta.title, nombre: state.name || 'VICUNIA', url: buildShareUrl(),
    detalle: [`${meta.primaryLabel}: ${primary.name}`, two ? `${meta.secondaryLabel}: ${secondary.name}` : 'Un solo color',
      state.piece === 'lapiz' && state.tube ? 'Con tubo de refuerzo' : ''].filter(Boolean).join(' · '),
    teclas: [['', primary.hex], ...(two ? [['', secondary.hex]] : [])],
  });
});

function renderSwatches() {
  const buildGroup = (container, onPick) => {
    if (!container) return;
    container.innerHTML = '';
    FILAMENTS.forEach((f) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn';
      btn.dataset.color = f.id;
      btn.setAttribute('aria-label', `Color ${colorReference(f)}`);
      btn.title = colorReference(f);
      btn.disabled = f.disponibilidad === 'agotado';
      const dot = document.createElement('span');
      dot.style.background = f.hex;
      btn.appendChild(dot);
      btn.addEventListener('click', () => onPick(f));
      container.appendChild(btn);
    });
  };

  buildGroup(primarySwatchesEl, (f) => {
    state.primaryId = f.id;
    if (state.piece === 'llavero') state.customTextInk = true;
    syncUI();
  });

  buildGroup(secondarySwatchesEl, (f) => {
    state.secondaryId = f.id;
    if (state.piece === 'llavero' && !state.customTextInk) {
      const autoInk = inkFor(f.hex);
      state.primaryId = autoInk === TINTA_NEGRA ? 'negro' : 'blanco';
    }
    syncUI();
  });
}

function syncUI() {
  const available = FILAMENTS.filter(color => color.disponibilidad !== 'agotado');
  for (const key of ['primaryId', 'secondaryId']) {
    if (available.length && !available.some(color => color.id === state[key]) && !/^#[0-9a-f]{6}$/i.test(state[key])) state[key] = available[0].id;
  }
  const meta = PIECE_META[state.piece];
  const displayName = state.name || 'VICUNIA';
  const c1 = capColor(state.primaryId);
  const c2 = capColor(state.secondaryId);

  if (headingEl) headingEl.textContent = meta.title;
  if (noteEl) noteEl.textContent = meta.note;
  if (nameInput && nameInput.value !== state.name) nameInput.value = state.name;
  if (nameCount) nameCount.textContent = `${state.name.length}/16`;

  pieceTabs.forEach((tab) => {
    const on = tab.dataset.piece === state.piece;
    tab.classList.toggle('active', on);
    tab.setAttribute('aria-selected', String(on));
  });

  if (toneSwitchEl) toneSwitchEl.hidden = !meta.allowSingleTone;
  if (pencilChecksEl) pencilChecksEl.hidden = state.piece !== 'lapiz';
  if (modeOptionsEl) modeOptionsEl.hidden = !meta.allowSingleTone && state.piece !== 'lapiz';

  oneColorBtn?.classList.toggle('active', !state.twoTone);
  oneColorBtn?.setAttribute('aria-pressed', String(!state.twoTone));
  twoColorBtn?.classList.toggle('active', state.twoTone);
  twoColorBtn?.setAttribute('aria-pressed', String(state.twoTone));

  if (primaryLabelEl) primaryLabelEl.textContent = meta.primaryLabel;
  if (primaryNameEl) primaryNameEl.textContent = c1.name;
  if (secondaryLabelEl) secondaryLabelEl.textContent = meta.secondaryLabel;
  if (secondaryNameEl) secondaryNameEl.textContent = c2.name;

  if (secondaryBlockEl) {
    secondaryBlockEl.hidden = meta.allowSingleTone && !state.twoTone;
  }

  primarySwatchesEl?.querySelectorAll('.swatch-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.color === state.primaryId);
  });
  secondarySwatchesEl?.querySelectorAll('.swatch-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.color === state.secondaryId);
  });

  const clickerHref = `clicker?word=${encodeURIComponent(displayName.replace(/\s+/g, '').slice(0, 10) || 'VICUNIA')}`;
  if (backClickerLink) backClickerLink.href = clickerHref;
  if (navBackClicker) navBackClicker.href = clickerHref;
  if (waBtn) waBtn.href = buildWhatsAppHref();

  molde({ forma: state.piece, nombre: state.name || 'VICUNIA' });
  if (preview) {
    preview.setState({
      piece: state.piece,
      name: displayName,
      primaryColor: c1.hex,
      secondaryColor: c2.hex,
      twoTone: state.twoTone,
      showPen: state.showPen,
      tube: state.tube,
    });
  }
}

function selectPiece(piece) {
  if (!PIECE_META[piece] || state.piece === piece) return;
  const meta = PIECE_META[piece];
  state.piece = piece;
  state.primaryId = meta.defaultPrimary;
  state.secondaryId = meta.defaultSecondary;
  state.twoTone = meta.twoToneDefault;
  state.customTextInk = false;
  colorPorNombre(true);
  syncUI();
  if (feedbackEl) feedbackEl.textContent = `Cambiado a: ${meta.title}.`;
}

pieceTabs.forEach((tab) => {
  tab.addEventListener('click', () => selectPiece(tab.dataset.piece));
});

nameInput?.addEventListener('input', () => {
  const clean = sanitizeClientName(nameInput.value, 16);
  state.name = clean;
  if (nameInput.value.trimEnd() !== clean) nameInput.value = clean;
  saveClientName(clean);
  colorPorNombre();
  syncUI();
});

oneColorBtn?.addEventListener('click', () => {
  state.twoTone = false;
  syncUI();
});

twoColorBtn?.addEventListener('click', () => {
  state.twoTone = true;
  syncUI();
});

showPenCheck?.addEventListener('change', () => {
  state.showPen = showPenCheck.checked;
  syncUI();
});

tubeCheck?.addEventListener('change', () => {
  state.tube = tubeCheck.checked;
  syncUI();
});

camPills.forEach((pill) => {
  pill.addEventListener('click', () => {
    const mode = pill.dataset.camView || 'iso';
    state.camView = mode;
    camPills.forEach((p) => {
      const on = p === pill;
      p.classList.toggle('active', on);
      p.setAttribute('aria-pressed', String(on));
    });
    preview?.setView(mode);
  });
});

spinBtn?.addEventListener('click', () => {
  state.autoRotate = !state.autoRotate;
  spinBtn.classList.toggle('active', state.autoRotate);
  spinBtn.setAttribute('aria-pressed', String(state.autoRotate));
  preview?.setAutoRotate(state.autoRotate);
});

randomBtn?.addEventListener('click', () => {
  const pool = [...FILAMENTS].sort(() => Math.random() - 0.5);
  if (state.piece === 'llavero') {
    const bg = pool.find((f) => f.id !== 'blanco' && f.id !== 'crema') || pool[0];
    state.secondaryId = bg.id;
    state.primaryId = inkFor(bg.hex) === TINTA_NEGRA ? 'negro' : 'blanco';
    state.customTextInk = false;
  } else {
    state.primaryId = pool[0].id;
    state.secondaryId = pool[1].id;
  }
  syncUI();
  if (feedbackEl) feedbackEl.textContent = 'Combinación aleatoria aplicada.';
});

shotBtn?.addEventListener('click', async () => {
  if (!preview) return;
  const blob = await preview.snapshot('#F3F0FF');
  if (!blob) return;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (state.name || 'vicunia').toLowerCase().replace(/\s+/g, '-');
  a.href = url;
  a.download = `vicunia-${state.piece}-${slug}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  if (feedbackEl) feedbackEl.textContent = 'Foto PNG descargada.';
});

shareBtn?.addEventListener('click', async () => {
  const url = buildShareUrl();
  try {
    window.history.replaceState(null, '', url);
  } catch {
    /* historial estático */
  }
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(url);
      if (feedbackEl) feedbackEl.textContent = 'Enlace del diseño copiado.';
      return;
    } catch {
      /* fallback debajo */
    }
  }
  if (feedbackEl) feedbackEl.textContent = url;
});

/* Lee colores iniciales de URL si vienen */
(function initColorsFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const c1 = params.get('c1');
  const c2 = params.get('c2');
  if (!c1 && !c2) colorPorNombre(true);
  if (c1 && FILAMENTS.some((f) => f.id === c1)) {
    state.primaryId = c1;
    state.customTextInk = true;
  }
  if (c2 && FILAMENTS.some((f) => f.id === c2)) {
    state.secondaryId = c2;
  }
})();

renderSwatches();
syncUI();

if (window.VicuniaCarga) window.VicuniaCarga.reintento = () => new URL(buildShareUrl()).search;
/* El 3D baja aparte: el nombre, los colores y el pedido ya funcionan con el molde. */
if (canvas) cargaEstudio().then(({ MultiPiecePreview }) => {
  let fallo = false;
  const visor = new MultiPiecePreview(canvas, {
    onReady: () => {
      preview = visor;
      preview.setAutoRotate(state.autoRotate);
      syncUI();
      molde({ estado: 'listo' });
    },
    onStats: (info) => {
      if (stageSummary && info) stageSummary.textContent = info;
    },
    onError: () => {
      fallo = true;
    },
  });
  try { visor.init(); } catch { fallo = true; }
  if (fallo) { preview = null; molde({ estado: 'sin3d' }); }
}).catch(() => molde({ estado: 'red' }));
loadPalette().then((loaded) => {
  if (!loaded) return;
  const params = new URLSearchParams(location.search);
  if (params.get('c1') && isValidColor(params.get('c1'))) state.primaryId = params.get('c1');
  if (params.get('c2') && isValidColor(params.get('c2'))) state.secondaryId = params.get('c2');
  colorPorNombre();
  renderSwatches(); syncUI();
});
