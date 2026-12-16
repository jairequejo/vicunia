import { ClickerPreview } from "./js/clicker/clicker3d.js";
import {
  FILAMENTS,
  BASE_COLORS,
  SYMBOLS,
  baseColor,
  capColor,
  inkFor,
  normalizeChar,
  normalizeWord,
} from "./js/clicker/palette.js";
import { sound } from "./js/clicker/sound.js";

const VICUNIA_WHATSAPP = "51907677175";
const MODELS_DATA_URL = "data/modelos.json";
const STORAGE_BASE = "";

const PALETTE_PRESETS = [
  {
    id: "arcoiris",
    name: "Arcoíris",
    base: "marfil",
    caps: ["rosado", "lavanda", "violeta", "turquesa", "mango", "azul-hielo", "coral", "verde", "naranja", "seda"],
  },
  {
    id: "pastel",
    name: "Pastel",
    base: "blanco",
    caps: ["rosa-pastel", "lavanda", "azul-hielo", "lima", "arena", "coral"],
  },
  {
    id: "lavanda",
    name: "Lavanda",
    base: "marfil",
    caps: ["violeta", "lavanda", "rosa-pastel", "blanco"],
  },
  {
    id: "atardecer",
    name: "Atardecer",
    base: "arena",
    caps: ["rojo", "naranja", "coral", "mango", "seda"],
  },
  {
    id: "bosque",
    name: "Bosque",
    base: "verde-sierra",
    caps: ["verde", "lima", "turquesa", "arena", "blanco"],
  },
  {
    id: "oscuro",
    name: "Carbón",
    base: "negro",
    caps: ["negro", "blanco", "rojo", "turquesa"],
  },
];

const SYMBOL_SVG_PATHS = {
  heart: '<path d="M12 20.2s-7.8-4.6-7.8-10A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.8 2.8c0 5.4-7.8 10-7.8 10Z"/>',
  star: '<path d="m12 3 2.7 5.9 6.3.7-4.7 4.3 1.3 6.3-5.6-3.2-5.6 3.2 1.3-6.3L3 9.6l6.3-.7z"/>',
  paw: '<circle cx="7" cy="8.5" r="2.1"/><circle cx="12" cy="6.8" r="2.1"/><circle cx="17" cy="8.5" r="2.1"/><path d="M6.2 15.6c0-2.6 2.6-4.4 5.8-4.4s5.8 1.8 5.8 4.4c0 2.2-2.1 3.4-4.3 3.4-.9 0-1.2.5-1.5.5s-.6-.5-1.5-.5c-2.2 0-4.3-1.2-4.3-3.4Z"/>',
  cat: '<path d="M4.5 9 4 3.5l5 2.6h6l5-2.6-.5 5.5"/><circle cx="12" cy="13" r="6"/><path d="M9.5 13h.01M14.5 13h.01M12 15.5v1.2"/>',
  cloud: '<path d="M7 18a4 4 0 0 1-.6-7.95A5.5 5.5 0 0 1 17 10.5a3.75 3.75 0 0 1 .4 7.5Z"/>',
  fire: '<path d="M12 2.5s4.8 4.4 4.8 8.4a4.8 4.8 0 0 1-9.6 0c0-1.7.7-3.2 1.7-4.3.2 1.4 1 2.4 2.1 2.8C11.5 7.5 11.2 4.6 12 2.5Z"/>',
  lightning: '<path d="M13.5 2 4 13.5h6L10.5 22 20 10.5h-6z"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z"/>',
  music: '<path d="M9 17V6l9-2v11"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="15.5" cy="15.5" r="2.5"/>',
  flower: '<circle cx="12" cy="6" r="2.6"/><circle cx="12" cy="18" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="12" r="2.6"/><circle cx="12" cy="12" r="2"/>',
  clover: '<circle cx="9" cy="9" r="3.2"/><circle cx="15" cy="9" r="3.2"/><circle cx="9" cy="15" r="3.2"/><circle cx="15" cy="15" r="3.2"/><path d="M12 12v9"/>',
  ribbon: '<path d="M12 9.5 5 5v9l7-4.5 7 4.5V5z"/><circle cx="12" cy="12" r="2"/><path d="M10.5 14 8 21l4-2.5 4 2.5-2.5-7"/>',
  duck: '<path d="M13.5 7.5a2.5 2.5 0 1 1-2.2-2.5"/><path d="M11.5 7.5C7 7.5 4 10 4 13.5a5 5 0 0 0 5 5h5a5 5 0 0 0 5-5c0-2-1-3.6-2.5-4.6"/><path d="M16.5 10.5H21l-3.2 2"/>',
  coffee: '<path d="M5 8h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4z"/><path d="M16 9.5h1.5a2.5 2.5 0 0 1 0 5H16"/><path d="M8 3.5V5M11 3.5V5"/>',
  airplane: '<path d="M12 2c.9 0 1.4.9 1.4 2v4.6l7.6 4.4v2.2l-7.6-2.3v4.3l2.4 1.8v1.9L12 19.6l-3.8 1.3v-1.9l2.4-1.8v-4.3L3 15.2v-2.2l7.6-4.4V4c0-1.1.5-2 1.4-2Z"/>',
};

const GALLERY_ICONS = {
  sparkles: '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
  layers: '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
  "key-round": '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
  store: '<path d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5"/><path d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244"/><path d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05"/>',
};

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const symbolName = (id) => SYMBOLS.find((s) => s.id === id)?.name || "Símbolo";

function makeSvg(paths, size = 16) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.8");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = paths;
  return svg;
}

/* ---------------- Menú móvil ---------------- */
const navToggle = document.getElementById("navToggle");
const mainNav = document.getElementById("mainNav");
function closeNav(focusToggle = false) {
  if (!navToggle || !mainNav) return;
  mainNav.classList.remove("open");
  navToggle.setAttribute("aria-expanded", "false");
  if (focusToggle) navToggle.focus();
}
if (navToggle && mainNav) {
  navToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", String(open));
  });
  mainNav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => closeNav(false)));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mainNav.classList.contains("open")) closeNav(true);
  });
  document.addEventListener("click", (e) => {
    if (mainNav.classList.contains("open") && !mainNav.contains(e.target) && !navToggle.contains(e.target)) {
      closeNav(false);
    }
  });
}

/* ---------------- Estado del Estudio 3D de Clicker ---------------- */
function buildCaps(word, preset = PALETTE_PRESETS[0]) {
  const letters = normalizeWord(word || "VICUNIA");
  const slots = clamp(letters.length, 2, 10);
  return {
    slots,
    baseColor: preset.base,
    caps: Array.from({ length: slots }, (_, i) => ({
      char: letters[i] || "A",
      symbol: "",
      color: preset.caps[i % preset.caps.length],
    })),
  };
}

const initial = buildCaps("VICUNIA", PALETTE_PRESETS[0]);
const state = {
  slots: initial.slots,
  baseColor: initial.baseColor,
  caps: initial.caps,
  selectedSlot: 0,
  activePreset: "arcoiris",
  qty: "1 – 11 unidades",
  drawerOpen: false,
  autoRotate: true,
  soundEnabled: true,
};

/* ---------------- Referencias DOM Estudio ---------------- */
const wordInput = document.getElementById("clickerWordInput");
const wordCount = document.getElementById("clickerWordCount");
const decBtn = document.getElementById("slotsDecBtn");
const incBtn = document.getElementById("slotsIncBtn");
const slotsReadout = document.getElementById("slotsReadout");

const palettePresetsEl = document.getElementById("palettePresets");
const randomPaletteBtn = document.getElementById("randomPaletteBtn");
const btn3dRandom = document.getElementById("btn3dRandom");

const slotStripEl = document.getElementById("clickerSlotStrip");
const drawerToggleBtn = document.getElementById("drawerToggleBtn");
const drawerToggleLabel = document.getElementById("drawerToggleLabel");
const keyDrawer = document.getElementById("keyDrawer");
const editorBadge = document.getElementById("clickerEditorBadge");
const charInput = document.getElementById("clickerCharInput");
const applyAllBtn = document.getElementById("clickerApplyAllBtn");
const capColorsEl = document.getElementById("clickerCapColors");
const symbolGridEl = document.getElementById("clickerSymbolGrid");
const baseColorsEl = document.getElementById("clickerBaseColors");

const qtyPills = document.querySelectorAll(".qty-pill");
const sendClickerWaBtn = document.getElementById("sendClickerWaBtn");
const copyClickerBtn = document.getElementById("copyClickerBtn");
const studioFeedback = document.getElementById("studioFeedback");

const stageSummary = document.getElementById("stage3dSummary");
const stageLoading = document.getElementById("stage3dLoading");
const stageFallback = document.getElementById("stage3dFallback");
const fallbackKeysEl = document.getElementById("fallbackKeys");
const canvas3d = document.getElementById("clicker3dCanvas");
const btn3dClick = document.getElementById("btn3dClick");
const btn3dSpin = document.getElementById("btn3dSpin");
const btn3dSound = document.getElementById("btn3dSound");
const btn3dReset = document.getElementById("btn3dReset");
const soundIconOn = document.getElementById("soundIconOn");
const soundIconOff = document.getElementById("soundIconOff");
const mobileWaBar = document.getElementById("mobileWaBar");
const mobileWaBtn = document.getElementById("mobileWaBtn");

let preview3d = null;
let fallbackMode = false;

function buildWhatsAppMessage() {
  const palabra = state.caps
    .slice(0, state.slots)
    .map((c) => (c.symbol ? `[${symbolName(c.symbol)}]` : c.char || "·"))
    .join("");
  const detalleTeclas = state.caps
    .slice(0, state.slots)
    .map((c, idx) => {
      const val = c.symbol ? symbolName(c.symbol) : c.char || "·";
      return `${idx + 1}:${val}(${capColor(c.color).name})`;
    })
    .join(" · ");

  return [
    "Hola VICUNIA, diseñé mi Clicker 3D y quiero cotizarlo:",
    `- Texto (${state.slots} teclas): ${palabra}`,
    `- Base: ${baseColor(state.baseColor).name}`,
    `- Colores por tecla: ${detalleTeclas}`,
    `- Cantidad: ${state.qty}`,
  ].join("\n");
}

function renderFallbackKeys() {
  if (!fallbackKeysEl) return;
  fallbackKeysEl.innerHTML = "";
  state.caps.slice(0, state.slots).forEach((cap) => {
    const col = capColor(cap.color);
    const chip = document.createElement("span");
    chip.className = "fallback-key";
    chip.style.background = col.hex;
    chip.style.color = inkFor(col.hex);
    if (cap.symbol && SYMBOL_SVG_PATHS[cap.symbol]) {
      chip.appendChild(makeSvg(SYMBOL_SVG_PATHS[cap.symbol], 16));
    } else {
      chip.textContent = cap.char || "·";
    }
    fallbackKeysEl.appendChild(chip);
  });
}

function setDrawerOpen(open) {
  state.drawerOpen = open;
  if (keyDrawer) keyDrawer.hidden = !open;
  if (drawerToggleBtn) drawerToggleBtn.setAttribute("aria-expanded", String(open));
  if (drawerToggleLabel) drawerToggleLabel.textContent = open ? "Ocultar" : "Personalizar";
}

function syncStudioUI() {
  const activeCap = state.caps[state.selectedSlot] || state.caps[0];
  const base = baseColor(state.baseColor);

  if (slotsReadout) slotsReadout.textContent = String(state.slots);
  if (wordCount) wordCount.textContent = `${state.slots}/10`;
  if (stageSummary) stageSummary.textContent = `${state.slots} teclas · Base ${base.name}`;
  if (editorBadge) editorBadge.textContent = `Tecla ${state.selectedSlot + 1}`;
  if (charInput && document.activeElement !== charInput) {
    charInput.value = activeCap.symbol ? "" : activeCap.char;
  }

  // Presets activos
  palettePresetsEl?.querySelectorAll(".preset-pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.preset === state.activePreset);
  });

  // Tira de teclas
  if (slotStripEl) {
    slotStripEl.innerHTML = "";
    state.caps.slice(0, state.slots).forEach((cap, idx) => {
      const col = capColor(cap.color);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `keycap-btn${idx === state.selectedSlot ? " active" : ""}`;
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(idx === state.selectedSlot));
      btn.setAttribute("aria-label", `Editar tecla ${idx + 1}: ${cap.symbol ? symbolName(cap.symbol) : cap.char}`);
      btn.style.background = col.hex;
      btn.style.color = inkFor(col.hex);
      if (cap.symbol && SYMBOL_SVG_PATHS[cap.symbol]) {
        btn.appendChild(makeSvg(SYMBOL_SVG_PATHS[cap.symbol], 18));
      } else {
        btn.textContent = cap.char || "·";
      }
      btn.addEventListener("click", () => {
        state.selectedSlot = idx;
        setDrawerOpen(true);
        syncStudioUI();
        preview3d?.press(idx);
      });
      slotStripEl.appendChild(btn);
    });
  }

  // Swatches activos en cajón
  capColorsEl?.querySelectorAll(".swatch-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.color === activeCap.color);
  });
  baseColorsEl?.querySelectorAll(".swatch-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.base === state.baseColor);
  });
  symbolGridEl?.querySelectorAll(".symbol-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.sym === (activeCap.symbol || ""));
  });

  // WhatsApp links actualizados en vivo
  const waUrl = `https://wa.me/${VICUNIA_WHATSAPP}?text=${encodeURIComponent(buildWhatsAppMessage())}`;
  if (sendClickerWaBtn) sendClickerWaBtn.href = waUrl;
  if (mobileWaBtn) mobileWaBtn.href = waUrl;

  if (preview3d) {
    preview3d.setState({
      slots: state.slots,
      baseColor: state.baseColor,
      caps: state.caps.slice(0, state.slots).map((c) => ({ ...c })),
    });
  }
  if (fallbackMode) renderFallbackKeys();
}

function buildStaticPalettes() {
  if (palettePresetsEl) {
    palettePresetsEl.innerHTML = "";
    PALETTE_PRESETS.forEach((p) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "preset-pill";
      btn.dataset.preset = p.id;
      const dots = document.createElement("span");
      dots.className = "preset-dots";
      p.caps.slice(0, 4).forEach((cId) => {
        const dot = document.createElement("i");
        dot.style.background = capColor(cId).hex;
        dots.appendChild(dot);
      });
      const label = document.createElement("span");
      label.textContent = p.name;
      btn.append(dots, label);
      btn.addEventListener("click", () => applyPreset(p));
      palettePresetsEl.appendChild(btn);
    });
  }

  if (capColorsEl) {
    capColorsEl.innerHTML = "";
    FILAMENTS.forEach((f) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch-btn";
      btn.dataset.color = f.id;
      btn.setAttribute("aria-label", `Color ${f.name}`);
      btn.title = f.name;
      const dot = document.createElement("span");
      dot.style.background = f.hex;
      btn.appendChild(dot);
      btn.addEventListener("click", () => {
        state.activePreset = "";
        state.caps[state.selectedSlot].color = f.id;
        syncStudioUI();
        preview3d?.press(state.selectedSlot);
      });
      capColorsEl.appendChild(btn);
    });
  }

  if (baseColorsEl) {
    baseColorsEl.innerHTML = "";
    BASE_COLORS.forEach((b) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "swatch-btn";
      btn.dataset.base = b.id;
      btn.setAttribute("aria-label", `Base ${b.name}`);
      btn.title = b.name;
      const dot = document.createElement("span");
      dot.style.background = b.hex;
      btn.appendChild(dot);
      btn.addEventListener("click", () => {
        state.activePreset = "";
        state.baseColor = b.id;
        syncStudioUI();
      });
      baseColorsEl.appendChild(btn);
    });
  }

  if (symbolGridEl) {
    symbolGridEl.innerHTML = "";
    const abcBtn = document.createElement("button");
    abcBtn.type = "button";
    abcBtn.className = "symbol-btn";
    abcBtn.dataset.sym = "";
    abcBtn.textContent = "ABC";
    abcBtn.title = "Usar letra";
    abcBtn.addEventListener("click", () => {
      state.caps[state.selectedSlot].symbol = "";
      if (!state.caps[state.selectedSlot].char) state.caps[state.selectedSlot].char = "A";
      syncStudioUI();
      preview3d?.press(state.selectedSlot);
    });
    symbolGridEl.appendChild(abcBtn);

    SYMBOLS.forEach((s) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "symbol-btn";
      btn.dataset.sym = s.id;
      btn.setAttribute("aria-label", s.name);
      btn.title = s.name;
      if (SYMBOL_SVG_PATHS[s.id]) btn.appendChild(makeSvg(SYMBOL_SVG_PATHS[s.id], 17));
      btn.addEventListener("click", () => {
        state.caps[state.selectedSlot].symbol = s.id;
        syncStudioUI();
        preview3d?.press(state.selectedSlot);
      });
      symbolGridEl.appendChild(btn);
    });
  }
}

function applyPreset(preset) {
  state.activePreset = preset.id;
  state.baseColor = preset.base;
  state.caps.forEach((cap, idx) => {
    cap.color = preset.caps[idx % preset.caps.length];
  });
  syncStudioUI();
  preview3d?.press(0);
  if (studioFeedback) studioFeedback.textContent = `Paleta aplicada: ${preset.name}`;
}

function applyRandomPalette() {
  const pool = [...FILAMENTS].sort(() => Math.random() - 0.5);
  const pickBase = BASE_COLORS[Math.floor(Math.random() * BASE_COLORS.length)];
  const mode = Math.floor(Math.random() * 3); // 0: multicolor, 1: dúo alternado, 2: monocromo contraste

  state.activePreset = "random";
  state.baseColor = pickBase.id;

  if (mode === 0) {
    state.caps.forEach((cap, idx) => {
      cap.color = pool[idx % pool.length].id;
    });
  } else if (mode === 1) {
    const a = pool[0].id;
    const b = pool[1].id;
    state.caps.forEach((cap, idx) => {
      cap.color = idx % 2 === 0 ? a : b;
    });
  } else {
    const solid = pool.find((f) => f.id !== pickBase.id) || pool[0];
    state.caps.forEach((cap) => {
      cap.color = solid.id;
    });
  }

  syncStudioUI();
  if (preview3d) {
    preview3d.press(0);
  } else if (state.soundEnabled) {
    sound.play(1);
  }
  if (studioFeedback) {
    studioFeedback.textContent = `Combinación aleatoria generada (Base ${pickBase.name}).`;
  }
}

function resizeSlots(newSlots) {
  const clamped = clamp(newSlots, 2, 10);
  const currentPreset = PALETTE_PRESETS.find((p) => p.id === state.activePreset) || PALETTE_PRESETS[0];
  while (state.caps.length < clamped) {
    const idx = state.caps.length;
    state.caps.push({
      char: "A",
      symbol: "",
      color: currentPreset.caps[idx % currentPreset.caps.length],
    });
  }
  state.slots = clamped;
  if (state.selectedSlot >= clamped) state.selectedSlot = clamped - 1;
  if (wordInput) {
    wordInput.value = state.caps
      .slice(0, clamped)
      .map((c) => c.char || "A")
      .join("");
  }
  syncStudioUI();
}

/* Eventos Controles Estudio */
wordInput?.addEventListener("input", () => {
  const clean = normalizeWord(wordInput.value);
  const chars = Array.from(clean).slice(0, 10);
  const newSlots = clamp(chars.length || 2, 2, 10);
  const preset = PALETTE_PRESETS.find((p) => p.id === state.activePreset) || PALETTE_PRESETS[0];

  while (state.caps.length < newSlots) {
    const idx = state.caps.length;
    state.caps.push({
      char: "A",
      symbol: "",
      color: preset.caps[idx % preset.caps.length],
    });
  }
  for (let i = 0; i < newSlots; i += 1) {
    if (chars[i]) {
      state.caps[i].char = chars[i];
      state.caps[i].symbol = "";
    }
  }
  state.slots = newSlots;
  if (state.selectedSlot >= newSlots) state.selectedSlot = newSlots - 1;
  syncStudioUI();
});

decBtn?.addEventListener("click", () => resizeSlots(state.slots - 1));
incBtn?.addEventListener("click", () => resizeSlots(state.slots + 1));

randomPaletteBtn?.addEventListener("click", applyRandomPalette);
btn3dRandom?.addEventListener("click", applyRandomPalette);

drawerToggleBtn?.addEventListener("click", () => setDrawerOpen(!state.drawerOpen));

document.querySelectorAll(".drawer-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.drawerTab;
    document.querySelectorAll(".drawer-tab").forEach((t) => {
      const on = t === tab;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", String(on));
    });
    document.querySelectorAll("[data-drawer-panel]").forEach((p) => {
      p.hidden = p.dataset.drawerPanel !== target;
    });
  });
});

charInput?.addEventListener("input", () => {
  const ch = normalizeChar(charInput.value);
  if (ch) {
    state.caps[state.selectedSlot].char = ch;
    state.caps[state.selectedSlot].symbol = "";
    if (wordInput) {
      wordInput.value = state.caps
        .slice(0, state.slots)
        .map((c) => c.char || "A")
        .join("");
    }
    syncStudioUI();
    preview3d?.press(state.selectedSlot);
  }
});

applyAllBtn?.addEventListener("click", () => {
  const color = state.caps[state.selectedSlot].color;
  state.activePreset = "";
  state.caps.forEach((cap) => {
    cap.color = color;
  });
  syncStudioUI();
  preview3d?.press(state.selectedSlot);
});

qtyPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    state.qty = pill.dataset.qty || "1 – 11 unidades";
    qtyPills.forEach((p) => p.classList.toggle("active", p === pill));
    syncStudioUI();
  });
});

copyClickerBtn?.addEventListener("click", async () => {
  const text = buildWhatsAppMessage();
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      if (studioFeedback) studioFeedback.textContent = "Detalle copiado para enviar por WhatsApp.";
      return;
    } catch (_) {
      // fallback debajo
    }
  }
  if (studioFeedback) studioFeedback.textContent = text;
});

/* Dock 3D */
btn3dClick?.addEventListener("click", () => {
  if (preview3d) {
    for (let i = 0; i < state.slots; i += 1) {
      window.setTimeout(() => preview3d?.press(i), i * 85);
    }
  } else if (state.soundEnabled) {
    sound.play(1);
  }
});

btn3dSpin?.addEventListener("click", () => {
  state.autoRotate = !state.autoRotate;
  btn3dSpin.classList.toggle("active", state.autoRotate);
  btn3dSpin.setAttribute("aria-pressed", String(state.autoRotate));
  preview3d?.setAutoRotate(state.autoRotate);
});

btn3dSound?.addEventListener("click", () => {
  state.soundEnabled = !state.soundEnabled;
  sound.setEnabled(state.soundEnabled);
  btn3dSound.classList.toggle("active", state.soundEnabled);
  btn3dSound.setAttribute("aria-pressed", String(state.soundEnabled));
  if (soundIconOn) soundIconOn.hidden = !state.soundEnabled;
  if (soundIconOff) soundIconOff.hidden = state.soundEnabled;
  if (state.soundEnabled) sound.play(1);
});

btn3dReset?.addEventListener("click", () => preview3d?.resetView());

/* Inicializar Three.js */
function init3D() {
  if (!canvas3d) return;
  preview3d = new ClickerPreview(canvas3d, {
    sound,
    onReady: () => {
      if (stageLoading) stageLoading.hidden = true;
      fallbackMode = false;
      if (stageFallback) stageFallback.hidden = true;
    },
    onSelect: (slot) => {
      if (typeof slot === "number" && slot >= 0 && slot < state.slots) {
        state.selectedSlot = slot;
        setDrawerOpen(true);
        syncStudioUI();
      }
    },
    onError: () => {
      fallbackMode = true;
      if (stageLoading) stageLoading.hidden = true;
      if (stageFallback) stageFallback.hidden = false;
      renderFallbackKeys();
    },
  });
  preview3d.setState({
    slots: state.slots,
    baseColor: state.baseColor,
    caps: state.caps.slice(0, state.slots).map((c) => ({ ...c })),
  });
  preview3d.init();
}

/* ---------------- Catálogo Curado (modelos.json) ---------------- */
const galleryGrid = document.getElementById("galleryGrid");
const galleryFilters = document.getElementById("galleryFilters");
const lineSelect = document.getElementById("lineSelect");
const familySelect = document.getElementById("familySelect");
const detailsInput = document.getElementById("detailsInput");
let loadedModels = [];

function mapCategoryToQuote(item) {
  if (item.categoria === "Empresas") return "Señalética y displays para negocios";
  if (item.categoria === "Eventos y Primera Comunión") return "Recuerdos Primera Comunión / Bautizo";
  if (item.categoria === "Llaveros y Clickers") return "Llaveros personalizados por lote";
  return "Mascotas 3D desde foto";
}

function renderGallery(category = "all") {
  if (!galleryGrid) return;
  const items = category === "all" ? loadedModels : loadedModels.filter((m) => m.categoria === category);
  galleryGrid.innerHTML = "";

  items.forEach((item) => {
    const card = document.createElement("article");
    card.className = "model-card";

    const media = document.createElement("div");
    media.className = "model-media";
    if (item.imagen) {
      const img = document.createElement("img");
      img.src = STORAGE_BASE ? `${STORAGE_BASE.replace(/\/$/, "")}/${item.imagen}` : item.imagen;
      img.alt = item.nombre;
      img.loading = "lazy";
      if (item.width && item.height) {
        img.width = item.width;
        img.height = item.height;
      }
      media.appendChild(img);
    } else {
      const ph = document.createElement("div");
      ph.className = "model-placeholder";
      const iconBox = document.createElement("span");
      iconBox.className = "placeholder-icon";
      iconBox.appendChild(makeSvg(GALLERY_ICONS[item.icono] || GALLERY_ICONS.sparkles, 24));
      const lbl = document.createElement("span");
      lbl.textContent = item.categoria;
      ph.append(iconBox, lbl);
      media.appendChild(ph);
    }

    const tag = document.createElement("span");
    tag.className = "model-tag";
    tag.textContent = item.categoria;
    media.appendChild(tag);

    const body = document.createElement("div");
    body.className = "model-body";

    const h3 = document.createElement("h3");
    h3.textContent = item.nombre;

    const p = document.createElement("p");
    p.textContent = item.personalizable || item.descripcion;

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "model-btn";
    btn.innerHTML = `<span>${item.piece === "clicker" ? "Diseñar en 3D" : "Cotizar"}</span>`;
    btn.appendChild(makeSvg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', 15));
    btn.addEventListener("click", () => {
      if (item.piece === "clicker") {
        document.getElementById("studio")?.scrollIntoView({ behavior: "smooth" });
        window.setTimeout(() => wordInput?.focus(), 350);
        return;
      }
      if (lineSelect) {
        lineSelect.value = item.linea?.includes("Empresas") ? "Vicunia Empresas (Lotes B2B)" : "Vicunia Personas (B2C)";
      }
      if (familySelect) familySelect.value = mapCategoryToQuote(item);
      if (detailsInput) detailsInput.value = `Me interesa: ${item.nombre}. `;
      document.getElementById("cotizar")?.scrollIntoView({ behavior: "smooth" });
      window.setTimeout(() => detailsInput?.focus(), 350);
    });

    body.append(h3, p, btn);
    card.append(media, body);
    galleryGrid.appendChild(card);
  });
}

galleryFilters?.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const cat = btn.dataset.cat || "all";
    galleryFilters.querySelectorAll(".filter-btn").forEach((b) => {
      const active = b === btn;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", String(active));
    });
    renderGallery(cat);
  });
});

async function loadGallery() {
  try {
    const res = await fetch(MODELS_DATA_URL);
    if (!res.ok) throw new Error("No se pudo cargar modelos.json");
    const json = await res.json();
    loadedModels = Array.isArray(json.modelos) ? json.modelos : [];
    renderGallery("all");
  } catch (err) {
    console.warn(err);
  }
}

/* ---------------- Cotizador secundario ---------------- */
const quoteForm = document.getElementById("quoteForm");
quoteForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const lines = [
    "Hola VICUNIA, quiero cotizar:",
    `- Línea: ${lineSelect?.value || "Vicunia Personas (B2C)"}`,
    `- Tipo: ${familySelect?.value || "Personalizado"}`,
    `- Cantidad: ${document.getElementById("qtySelect")?.value || "1 – 11 unidades"}`,
  ];
  const dateVal = document.getElementById("eventDate")?.value;
  if (dateVal) lines.push(`- Fecha estimada: ${dateVal}`);
  const desc = detailsInput?.value.trim();
  if (desc) lines.push(`- Detalle: ${desc}`);
  window.open(`https://wa.me/${VICUNIA_WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`, "_blank", "noopener,noreferrer");
});

/* ---------------- Barra móvil al scrollear ---------------- */
window.addEventListener(
  "scroll",
  () => {
    if (mobileWaBar) mobileWaBar.classList.toggle("is-visible", window.scrollY > 420);
  },
  { passive: true }
);

/* ---------------- Arranque ---------------- */
buildStaticPalettes();
syncStudioUI();
init3D();
loadGallery();
