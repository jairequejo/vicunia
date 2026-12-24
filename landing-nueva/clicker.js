import { ClickerPreview } from "./js/clicker/clicker3d.js?v=11";
import {
  FILAMENTS,
  BASE_COLORS,
  SYMBOLS,
  baseColor,
  capColor,
  colorEmoji,
  inkFor,
  isValidColor,
  normalizeChar,
  normalizeWord,
  loadPalette,
  colorReference,
} from "./js/clicker/palette.js?v=10";
import { sound } from "./js/clicker/sound.js?v=2";
import { agregarAlPedido } from "./js/pedido.js?v=1";
import { resolveInitialName, saveClientName, getSavedName, sanitizeClientName } from "./js/shared-name.js?v=2";

const VICUNIA_WHATSAPP = "51907677175";
const STYLE_STORAGE_KEY = "vicunia.styleProfile.v1";
// Tintas de letra de la carta de filamentos: negra sobre teclas claras, clara sobre oscuras.
const TINTA_NEGRA = inkFor("#FFFFFF");
const TINTA_CLARA = inkFor("#000000");

const STYLE_PROFILES = {
  femenino: {
    label: "Femenino",
    caps: ["lila", "celeste", "amarillo-girasol", "rosa-pastel", "fucsia", "violeta", "turquesa", "crema", "amarillo-limon", "blanco"],
    bases: ["blanco", "negro"],
    combos: [
      { base: "blanco", caps: ["lila", "celeste", "amarillo-girasol"] },
      { base: "negro", caps: ["fucsia", "rosa-pastel", "lila"] },
      { base: "blanco", caps: ["rosa-pastel", "crema", "celeste"] },
      { base: "negro", caps: ["violeta", "fucsia", "celeste"] },
      { base: "blanco", caps: ["turquesa", "rosa-pastel", "amarillo-girasol"] },
      { base: "negro", caps: ["lila", "rosa-pastel", "blanco"] },
      { base: "blanco", caps: ["fucsia", "lila", "violeta", "rosa-pastel"] },
      { base: "negro", caps: ["turquesa", "lila", "amarillo-limon"] },
      { base: "blanco", caps: ["celeste", "turquesa", "blanco", "lila"] },
      { base: "negro", caps: ["fucsia", "amarillo-girasol", "rosa-pastel", "blanco"] },
    ],
  },
  masculino: {
    label: "Masculino",
    caps: ["rojo", "azul", "verde", "negro", "blanco", "naranja", "verde-bosque", "turquesa", "celeste", "terracota", "crema", "amarillo-girasol"],
    bases: ["blanco", "negro"],
    combos: [
      { base: "blanco", caps: ["rojo", "azul", "verde"] },
      { base: "negro", caps: ["rojo", "azul", "verde"] },
      { base: "negro", caps: ["azul", "celeste", "blanco"] },
      { base: "blanco", caps: ["negro", "rojo", "blanco"] },
      { base: "negro", caps: ["verde", "verde-bosque", "negro", "blanco"] },
      { base: "blanco", caps: ["azul", "naranja", "blanco"] },
      { base: "negro", caps: ["rojo", "naranja", "amarillo-girasol"] },
      { base: "blanco", caps: ["verde", "terracota", "crema"] },
      { base: "negro", caps: ["turquesa", "azul", "verde-bosque"] },
      { base: "blanco", caps: ["azul", "rojo", "amarillo-girasol", "verde"] },
    ],
  },
  neutro: {
    label: "Sin marcar",
    caps: null,
    bases: ["blanco", "negro"],
    combos: [
      { base: "blanco", caps: ["negro", "blanco"] },
      { base: "negro", caps: ["blanco", "negro"] },
    ],
  },
};

function loadSavedStyleProfile() {
  try {
    const val = localStorage.getItem(STYLE_STORAGE_KEY);
    return val && STYLE_PROFILES[val] ? val : "neutro";
  } catch {
    return "neutro";
  }
}

const SYMBOL_EMOJI = {
  heart: "❤️",
  star: "⭐",
  paw: "🐾",
  cat: "🐱",
  cloud: "☁️",
  fire: "🔥",
  lightning: "⚡",
  moon: "🌙",
  music: "🎵",
  flower: "🌸",
  clover: "🍀",
  ribbon: "🎀",
  duck: "🦆",
  coffee: "☕",
  airplane: "✈️",
};

const KEYCAP_NUM = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];

const PALETTE_PRESETS = [
  {
    id: "arcoiris",
    name: "Arcoíris",
    base: "blanco",
    caps: ["lila", "celeste", "amarillo-girasol"],
  },
  {
    id: "pastel",
    name: "Dulce",
    base: "blanco",
    caps: ["rosa-pastel", "celeste", "crema", "lila", "fucsia"],
  },
  {
    id: "lavanda",
    name: "Fucsia & Lila",
    base: "blanco",
    caps: ["violeta", "fucsia", "lila", "rosa-pastel", "blanco"],
  },
  {
    id: "atardecer",
    name: "Cálidos",
    base: "negro",
    caps: ["rojo", "naranja", "amarillo-girasol", "crema"],
  },
  {
    id: "bosque",
    name: "Tierra & Verde",
    base: "blanco",
    caps: ["verde", "terracota", "verde-bosque", "crema", "blanco"],
  },
  {
    id: "oscuro",
    name: "Carbón & Rojo",
    base: "negro",
    caps: ["negro", "blanco", "rojo", "azul", "turquesa"],
  },
];

function nextColorForSlot(idx) {
  const profile = STYLE_PROFILES[state?.styleProfile];
  const defaultCaps = profile?.combos?.[0]?.caps;
  const pool = defaultCaps?.length ? defaultCaps : (profile?.caps?.length ? profile.caps : PALETTE_PRESETS[0].caps);
  return pool[idx % pool.length];
}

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

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const symbolName = (id) => SYMBOLS.find((s) => s.id === id)?.name || "Símbolo";
const validSymbol = (id) => SYMBOLS.some((s) => s.id === id);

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

/* ---------------- Estado inicial desde URLSearchParams ---------------- */
function buildCaps(word, preset = PALETTE_PRESETS[0]) {
  const letters = normalizeWord(word || "VICUNIA");
  const slots = clamp(letters.length || 7, 2, 10);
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

function parseInitialStateFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const rawUrlWord = params.get("word") || params.get("name") || "";
  const urlWord = normalizeWord(rawUrlWord);
  const fallbackSaved = normalizeWord(resolveInitialName("VICUNIA"));
  const word = urlWord.length >= 2 ? urlWord : (fallbackSaved.length >= 2 ? fallbackSaved : "VICUNIA");
  if (urlWord.length >= 2) {
    saveClientName(rawUrlWord || urlWord);
  }

  const presetParam = (params.get("preset") || "").toLowerCase();
  const matchedPreset = PALETTE_PRESETS.find((p) => p.id === presetParam) || PALETTE_PRESETS[0];
  const built = buildCaps(word, matchedPreset);

  let activePreset = matchedPreset.id;
  const baseParam = (params.get("base") || "").trim().toLowerCase();
  if (baseParam && isValidColor(baseParam)) {
    built.baseColor = baseParam;
    if (!params.get("preset")) activePreset = "";
  }

  const capsParam = (params.get("caps") || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (capsParam.length) {
    built.caps.forEach((cap, idx) => {
      const candidate = capsParam[idx % capsParam.length];
      if (isValidColor(candidate)) cap.color = candidate;
    });
    if (!params.get("preset")) activePreset = "";
  }

  const symsParam = (params.get("syms") || "").split(",").filter(Boolean);
  symsParam.forEach((pair) => {
    const [idxRaw, symId] = pair.split(":");
    const idx = Number.parseInt(idxRaw, 10);
    if (!Number.isNaN(idx) && idx >= 0 && idx < built.slots && validSymbol(symId)) {
      built.caps[idx].symbol = symId;
    }
  });

  const hasExplicitDesign = Boolean(
    params.get("caps") || params.get("skipIntro") === "1"
  );

  return {
    word,
    slots: built.slots,
    baseColor: built.baseColor,
    caps: built.caps,
    activePreset,
    hasExplicitDesign,
  };
}

const initial = parseInitialStateFromUrl();
const state = {
  slots: initial.slots,
  baseColor: initial.baseColor,
  caps: initial.caps,
  selectedSlot: 0,
  activePreset: initial.activePreset,
  activeStep: 1,
  paintMode: "single",
  camView: "iso",
  qty: "1 unidad",
  extras: new Set(),
  autoRotate: true,
  soundEnabled: true,
  styleProfile: loadSavedStyleProfile(),
  mobileView: "edit",
};

/* ---------------- Referencias DOM Estudio ---------------- */
const wordInput = document.getElementById("clickerWordInput");
const wordCount = document.getElementById("clickerWordCount");
const decBtn = document.getElementById("slotsDecBtn");
const incBtn = document.getElementById("slotsIncBtn");
const slotsReadout = document.getElementById("slotsReadout");

const stepTabs = document.querySelectorAll("[data-step]");
const stepPanels = document.querySelectorAll("[data-step-panel]");
const gotoStepBtns = document.querySelectorAll("[data-goto-step]");

const slotStripEl = document.getElementById("clickerSlotStrip");
const colorSlotStripEl = document.getElementById("colorSlotStrip");
const step1SlotBadge = document.getElementById("step1SlotBadge");
const charInput = document.getElementById("clickerCharInput");
const addSymbolEndBtn = document.getElementById("addSymbolEndBtn");
const symbolAccordion = document.getElementById("symbolAccordion");
const symbolAccordionState = document.getElementById("symbolAccordionState");
const symbolGridEl = document.getElementById("clickerSymbolGrid");

const palettePresetsEl = document.getElementById("palettePresets");
const randomPaletteBtn = document.getElementById("randomPaletteBtn");
const btn3dRandom = document.getElementById("btn3dRandom");
const paintModeSingle = document.getElementById("paintModeSingle");
const paintModeAll = document.getElementById("paintModeAll");
const paintModeBase = document.getElementById("paintModeBase");
const colorSlotWrap = document.getElementById("colorSlotWrap");
const capColorsBlock = document.getElementById("capColorsBlock");
const baseColorsBlock = document.getElementById("baseColorsBlock");
const activeCapColorName = document.getElementById("activeCapColorName");
const activeBaseColorName = document.getElementById("activeBaseColorName");
const capColorsEl = document.getElementById("clickerCapColors");
const baseColorsEl = document.getElementById("clickerBaseColors");

const EXTRA_PRODUCTS = {
  llavero: "🔑 Llavero 3D con Sombra",
  lapiz: "✏️ Nombre 3D para Lápiz",
  esfera: "❄️ Esfera de Nieve Navideña 3D",
};

const orderSummaryCard = document.getElementById("orderSummaryCard");
const openConfirmModalBtn = document.getElementById("openConfirmModalBtn");
const confirmOrderModal = document.getElementById("confirmOrderModal");
const closeConfirmModalBtn = document.getElementById("closeConfirmModalBtn");
const modalClickerMeta = document.getElementById("modalClickerMeta");
const modalMiniTray = document.getElementById("modalMiniTray");
const modalMiniKeys = document.getElementById("modalMiniKeys");
const modalSendWaBtn = document.getElementById("modalSendWaBtn");
const modalSendWaLabel = document.getElementById("modalSendWaLabel");
const modalSuggestName = document.getElementById("modalSuggestName");
const modalLlaveroLink = document.getElementById("modalLlaveroLink");
const modalLapizLink = document.getElementById("modalLapizLink");
const modalEsferaLink = document.getElementById("modalEsferaLink");
const modalSvgPencilText = document.getElementById("modalSvgPencilText");
const modalSvgKeychainRing = document.getElementById("modalSvgKeychainRing");
const modalSvgKeychainTab = document.getElementById("modalSvgKeychainTab");
const modalSvgKeychainHole = document.getElementById("modalSvgKeychainHole");
const modalSvgKeychainShadow = document.getElementById("modalSvgKeychainShadow");
const modalSvgKeychainText = document.getElementById("modalSvgKeychainText");
const modalSvgGlobeText = document.getElementById("modalSvgGlobeText");
const modalExtraBtns = document.querySelectorAll("[data-extra-toggle]");
const shareClickerBtn = document.getElementById("shareClickerBtn");
const downloadPngBtn = document.getElementById("downloadPngBtn");
const copyClickerBtn = document.getElementById("copyClickerBtn");
const studioFeedback = document.getElementById("studioFeedback");

const stageSummary = document.getElementById("stage3dSummary");
const stageActiveKey = document.getElementById("stageActiveKey");
const camPills = document.querySelectorAll("[data-cam-view]");
const stageLoading = document.getElementById("stage3dLoading");
const stageFallback = document.getElementById("stage3dFallback");
const fallbackKeysEl = document.getElementById("fallbackKeys");
const canvas3d = document.getElementById("clicker3dCanvas");
const btn3dClick = document.getElementById("btn3dClick");
const btn3dSpin = document.getElementById("btn3dSpin");
const btn3dSound = document.getElementById("btn3dSound");
const btn3dSnapshot = document.getElementById("btn3dSnapshot");
const soundIconOn = document.getElementById("soundIconOn");
const soundIconOff = document.getElementById("soundIconOff");
const mobileWaBar = document.getElementById("mobileWaBar");
const mobileWaBtn = document.getElementById("mobileWaBtn");

const studioSection = document.getElementById("studio");
const mobileIntroCard = document.getElementById("mobileIntroCard");
const introKickerText = document.getElementById("introKickerText");
const introTitle = document.getElementById("introTitle");
const introLead = document.getElementById("introLead");
const introCachedPill = document.getElementById("introCachedPill");
const introNameInput = document.getElementById("introNameInput");
const introNameCount = document.getElementById("introNameCount");
const introError = document.getElementById("introError");
const introGenderCards = document.querySelectorAll("[data-style-profile]");
const introStartBtn = document.getElementById("introStartBtn");
const introStartLabel = document.getElementById("introStartLabel");
const introSkipBtn = document.getElementById("introSkipBtn");
const styleChoicePills = document.querySelectorAll("[data-style-choice]");

const clickerWorkspace = document.getElementById("clickerWorkspace");
const studioPanelEl = document.querySelector(".studio-panel");
const studioStageColEl = document.querySelector(".studio-stage-col");
const stageTopEl = document.querySelector(".stage-top");
const mobileViewBar = document.getElementById("mobileViewBar");
const mobileViewTabs = document.querySelectorAll(".mobile-view-tab");
const mobileMiniPreview = document.getElementById("mobileMiniPreview");
const mobileMiniMeta = document.getElementById("mobileMiniMeta");
const mobileOpen3dBtn = document.getElementById("mobileOpen3dBtn");
const mobileMiniTray = document.getElementById("mobileMiniTray");
const mobileMiniKeys = document.getElementById("mobileMiniKeys");
const mobileBackToEditBar = document.getElementById("mobileBackToEditBar");
const mobileBackEditBtn = document.getElementById("mobileBackEditBtn");
const mobileFloatingSwitch = document.getElementById("mobileFloatingSwitch");
const mobileFloatingSwitchLabel = document.getElementById("mobileFloatingSwitchLabel");
const mobileFloatingIcon3d = document.getElementById("mobileFloatingIcon3d");
const mobileFloatingIconEdit = document.getElementById("mobileFloatingIconEdit");
const nameSuggestions = document.getElementById("nameSuggestions");

const suggestNameHeading = document.getElementById("suggestNameHeading");
const suggestLapizCard = document.getElementById("suggestLapizCard");
const suggestLlaveroCard = document.getElementById("suggestLlaveroCard");
const suggestEsferaCard = document.getElementById("suggestEsferaCard");
const suggestLapizCta = document.getElementById("suggestLapizCta");
const suggestLlaveroCta = document.getElementById("suggestLlaveroCta");
const suggestEsferaCta = document.getElementById("suggestEsferaCta");
const svgPencilText = document.getElementById("svgPencilText");
const svgKeychainRing = document.getElementById("svgKeychainRing");
const svgKeychainTab = document.getElementById("svgKeychainTab");
const svgKeychainHole = document.getElementById("svgKeychainHole");
const svgKeychainShadow = document.getElementById("svgKeychainShadow");
const svgKeychainText = document.getElementById("svgKeychainText");
const svgGlobeText = document.getElementById("svgGlobeText");

if (wordInput) wordInput.value = initial.word;

let preview3d = null;
let fallbackMode = false;
let prevWordChars = Array.from(initial.word);

function currentLettersName() {
  const raw = state.caps
    .slice(0, state.slots)
    .map((c) => c.char || "")
    .join("")
    .trim();
  return raw || "VICUNIA";
}

function syncProductSvgPreviews(name, targets) {
  const len = name.length;
  const pencilFontSize = len > 8 ? 20 : len > 6 ? 24 : 28;
  const keyFontSize = len > 8 ? 21 : len > 6 ? 25 : 29;
  const globeFontSize = len > 8 ? 13 : len > 6 ? 15.5 : 18.5;

  if (targets.pencilText) {
    targets.pencilText.textContent = name;
    targets.pencilText.style.fontSize = `${pencilFontSize}px`;
  }
  if (targets.keychainShadow && targets.keychainText) {
    targets.keychainShadow.textContent = name;
    targets.keychainText.textContent = name;
    targets.keychainShadow.style.fontSize = `${keyFontSize}px`;
    targets.keychainText.style.fontSize = `${keyFontSize}px`;
    const estWidth = Math.min(185, len * keyFontSize * 0.62);
    const tabX = Math.max(28, Math.round(150 - estWidth / 2 - 12));
    if (targets.keychainTab) targets.keychainTab.setAttribute("cx", String(tabX));
    if (targets.keychainHole) targets.keychainHole.setAttribute("cx", String(tabX));
    if (targets.keychainRing) targets.keychainRing.setAttribute("cx", String(Math.max(14, tabX - 16)));
    const firstCap = capColor(state.caps[0]?.color || "lila");
    const ink = inkFor(firstCap.hex);
    targets.keychainShadow.style.fill = firstCap.hex;
    targets.keychainShadow.style.stroke = firstCap.hex;
    if (targets.keychainTab) targets.keychainTab.style.fill = firstCap.hex;
    targets.keychainText.style.fill = ink;
  }
  if (targets.globeText) {
    targets.globeText.textContent = name;
    targets.globeText.style.fontSize = `${globeFontSize}px`;
  }
}

function resolveDisplayClientName() {
  const rawLetters = currentLettersName();
  const saved = getSavedName();
  if (saved && saved.toLocaleUpperCase("es") === rawLetters.toLocaleUpperCase("es")) {
    return saved;
  }
  saveClientName(rawLetters);
  return rawLetters;
}

function updateSuggestions() {
  const name = resolveDisplayClientName();

  if (suggestNameHeading) suggestNameHeading.textContent = name;

  const q = encodeURIComponent(name);
  if (suggestLapizCard) suggestLapizCard.href = `personalizar?tipo=lapiz&name=${q}`;
  if (suggestLlaveroCard) suggestLlaveroCard.href = `personalizar?tipo=llavero&name=${q}`;
  if (suggestEsferaCard) suggestEsferaCard.href = `personalizar?tipo=esfera&name=${q}`;

  if (suggestLapizCta) suggestLapizCta.textContent = `Diseñar «${name}» en lápiz →`;
  if (suggestLlaveroCta) suggestLlaveroCta.textContent = `Diseñar «${name}» en llavero →`;
  if (suggestEsferaCta) suggestEsferaCta.textContent = `Diseñar «${name}» en bola de nieve →`;

  syncProductSvgPreviews(name, {
    pencilText: svgPencilText,
    keychainRing: svgKeychainRing,
    keychainTab: svgKeychainTab,
    keychainHole: svgKeychainHole,
    keychainShadow: svgKeychainShadow,
    keychainText: svgKeychainText,
    globeText: svgGlobeText,
  });
}

function currentDisplayWord() {
  return state.caps
    .slice(0, state.slots)
    .map((c) => (c.symbol ? `[${symbolName(c.symbol)}]` : c.char || "·"))
    .join("");
}

function buildShareUrl() {
  const url = new URL(window.location.href);
  const params = new URLSearchParams();
  const word = state.caps
    .slice(0, state.slots)
    .map((c) => c.char || "A")
    .join("");
  params.set("word", word);
  params.set("base", state.baseColor);
  params.set(
    "caps",
    state.caps
      .slice(0, state.slots)
      .map((c) => c.color)
      .join(",")
  );
  const syms = state.caps
    .slice(0, state.slots)
    .map((c, idx) => (c.symbol ? `${idx}:${c.symbol}` : ""))
    .filter(Boolean);
  if (syms.length) params.set("syms", syms.join(","));
  url.pathname = url.pathname.replace(/\/index\.html$/i, "/").replace(/\.html$/i, "");
  url.search = params.toString();
  url.hash = "";
  return url.toString();
}

function buildWhatsAppMessage() {
  const palabra = currentDisplayWord();
  const baseObj = baseColor(state.baseColor);
  const baseEmoji = colorEmoji(baseObj.id);
  const activeCaps = state.caps.slice(0, state.slots);

  const uniqueColors = [];
  const seenColorIds = new Set();
  activeCaps.forEach((c) => {
    const col = capColor(c.color);
    if (!seenColorIds.has(col.id)) {
      seenColorIds.add(col.id);
      uniqueColors.push(colorReference(col));
    }
  });

  const lineasTeclas = activeCaps
    .map((c, idx) => {
      const col = capColor(c.color);
      const em = colorEmoji(col.id);
      const num = KEYCAP_NUM[idx] || `${idx + 1}.`;
      const val = c.symbol
        ? `${SYMBOL_EMOJI[c.symbol] || "✨"} ${symbolName(c.symbol)}`
        : `*${c.char || "·"}*`;
      const inkHint = inkFor(col.hex) === TINTA_NEGRA ? " (letra negra)" : "";
      return `${num} ${val} → ${colorReference(col)}${inkHint}`;
    })
    .join("\n");

  const extraNames = [...state.extras]
    .map((key) => EXTRA_PRODUCTS[key])
    .filter(Boolean);

  return [
    "✨ ¡Hola VICUNIA! Diseñé mi Clicker 3D y quiero cotizarlo:",
    "",
    `🔤 *Texto (${state.slots} teclas):* ${palabra}`,
    `🧱 *Base (cuerpo):* ${colorReference(baseObj)}`,
    `🎨 *Colores de teclas:* ${uniqueColors.join(" · ")}`,
    "⌨️ *Detalle tecla por tecla:*",
    lineasTeclas,
    "",
    `📦 *Cantidad:* ${state.qty} (personalizado)`,
    extraNames.length ? `🎁 *También me interesa con este nombre:* ${extraNames.join(" · ")}` : null,
    `🔗 *Ver mi diseño:* ${buildShareUrl()}`,
  ]
    .filter((line) => line !== null)
    .join("\n");
}

function renderFallbackKeys() {
  if (!fallbackKeysEl) return;
  fallbackKeysEl.innerHTML = "";
  state.caps.slice(0, state.slots).forEach((cap) => {
    const col = capColor(cap.color);
    const chip = document.createElement("span");
    chip.className = "fallback-key";
    const ink = inkFor(col.hex);
    chip.style.background = col.hex;
    chip.style.color = ink;
    chip.style.textShadow = ink === TINTA_CLARA ? "0 1px 2px rgba(34, 36, 70, 0.38)" : "none";
    if (cap.symbol && SYMBOL_SVG_PATHS[cap.symbol]) {
      chip.appendChild(makeSvg(SYMBOL_SVG_PATHS[cap.symbol], 16));
    } else {
      chip.textContent = cap.char || "·";
    }
    fallbackKeysEl.appendChild(chip);
  });
}

function renderSlotStrip(containerEl) {
  if (!containerEl) return;
  containerEl.innerHTML = "";
  state.caps.slice(0, state.slots).forEach((cap, idx) => {
    const col = capColor(cap.color);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `keycap-btn${idx === state.selectedSlot ? " active" : ""}`;
    btn.setAttribute("role", "tab");
    btn.setAttribute("aria-selected", String(idx === state.selectedSlot));
    btn.setAttribute("aria-label", `Tecla ${idx + 1}: ${cap.symbol ? symbolName(cap.symbol) : cap.char}`);
    const ink = inkFor(col.hex);
    btn.style.background = col.hex;
    btn.style.color = ink;
    btn.style.textShadow = ink === TINTA_CLARA ? "0 1px 2px rgba(34, 36, 70, 0.38)" : "none";
    if (cap.symbol && SYMBOL_SVG_PATHS[cap.symbol]) {
      btn.appendChild(makeSvg(SYMBOL_SVG_PATHS[cap.symbol], 18));
    } else {
      btn.textContent = cap.char || "·";
    }
    btn.addEventListener("click", () => {
      state.selectedSlot = idx;
      syncStudioUI();
      preview3d?.press(idx);
    });
    containerEl.appendChild(btn);
  });
}

function renderOrderSummary() {
  if (!orderSummaryCard) return;
  const base = baseColor(state.baseColor);
  const texto = currentDisplayWord();
  const chipsHtml = state.caps
    .slice(0, state.slots)
    .map((cap, idx) => {
      const c = capColor(cap.color);
      const label = cap.symbol ? symbolName(cap.symbol) : cap.char || "·";
      return `<span class="summary-chip"><i style="background:${c.hex}"></i>${idx + 1}: ${label} (${c.name})</span>`;
    })
    .join("");

  orderSummaryCard.innerHTML = `
    <div class="summary-head">
      <div>
        <span class="micro-label">Tu diseño listo</span>
        <h2 class="summary-title">${texto}</h2>
      </div>
      <span class="stage-pill">${state.slots} teclas · Base ${base.name}</span>
    </div>
    <div class="summary-chips">${chipsHtml}</div>
  `;
}

function syncSuggestionsVisibility() {
  if (!nameSuggestions) return;
  const introOpen = Boolean(clickerWorkspace?.classList.contains("is-intro-open"));
  nameSuggestions.hidden = introOpen || state.activeStep !== 3;
}

function setActiveStep(step) {
  const targetStep = clamp(Number(step) || 1, 1, 3);
  state.activeStep = targetStep;
  stepTabs.forEach((tab) => {
    const on = Number(tab.dataset.step) === targetStep;
    tab.classList.toggle("active", on);
    tab.setAttribute("aria-selected", String(on));
  });
  stepPanels.forEach((panel) => {
    panel.hidden = Number(panel.dataset.stepPanel) !== targetStep;
  });
  syncSuggestionsVisibility();
}

function syncStudioUI() {
  const available = FILAMENTS.filter(color => color.disponibilidad !== "agotado");
  if (available.length) state.caps.forEach(cap => {
    if (!available.some(color => color.id === cap.color) && !/^#[0-9a-f]{6}$/i.test(cap.color)) cap.color = available[0].id;
  });
  const bases = BASE_COLORS.filter(color => color.disponibilidad !== "agotado");
  if (bases.length && !bases.some(color => color.id === state.baseColor)) state.baseColor = bases[0].id;
  const activeCap = state.caps[state.selectedSlot] || state.caps[0];
  const activeCapCol = capColor(activeCap.color);
  const base = baseColor(state.baseColor);
  const activeVal = activeCap.symbol ? symbolName(activeCap.symbol) : activeCap.char || "·";

  if (slotsReadout) slotsReadout.textContent = String(state.slots);
  if (wordCount) wordCount.textContent = `${state.slots}/10`;
  if (stageSummary) stageSummary.textContent = `${state.slots} teclas · Base ${base.name}`;
  if (stageActiveKey) stageActiveKey.textContent = `Tecla ${state.selectedSlot + 1}: ${activeVal} · ${activeCapCol.name}`;
  if (step1SlotBadge) step1SlotBadge.textContent = `Tecla ${state.selectedSlot + 1} · ${activeVal}`;
  if (symbolAccordionState) {
    symbolAccordionState.textContent = activeCap.symbol ? symbolName(activeCap.symbol) : "15 íconos";
  }
  if (activeCapColorName) {
    activeCapColorName.textContent = state.paintMode === "all" ? `Todas (${activeCapCol.name})` : activeCapCol.name;
  }
  if (activeBaseColorName) activeBaseColorName.textContent = base.name;

  if (charInput && document.activeElement !== charInput) {
    charInput.value = activeCap.symbol ? "" : activeCap.char;
  }

  palettePresetsEl?.querySelectorAll(".preset-pill").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.preset === state.activePreset);
  });

  renderSlotStrip(slotStripEl);
  renderSlotStrip(colorSlotStripEl);
  renderMobileMiniPreview();

  capColorsEl?.querySelectorAll(".swatch-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.color === activeCap.color);
  });
  baseColorsEl?.querySelectorAll(".swatch-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.base === state.baseColor);
  });
  symbolGridEl?.querySelectorAll(".symbol-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.sym === (activeCap.symbol || ""));
  });

  renderOrderSummary();
  updateSuggestions();

  const waUrl = `https://wa.me/${VICUNIA_WHATSAPP}?text=${encodeURIComponent(buildWhatsAppMessage())}`;
  if (modalSendWaBtn) modalSendWaBtn.href = waUrl;
  if (mobileWaBtn) mobileWaBtn.href = waUrl;
  syncConfirmModal();

  if (preview3d) {
    preview3d.select(state.selectedSlot);
    preview3d.setState({
      slots: state.slots,
      baseColor: state.baseColor,
      caps: state.caps.slice(0, state.slots).map((c) => ({ ...c })),
    });
  }
  if (fallbackMode) renderFallbackKeys();
}

function triggerWaveClick() {
  if (preview3d) {
    for (let i = 0; i < state.slots; i += 1) {
      window.setTimeout(() => preview3d?.press(i), i * 75);
    }
  } else if (state.soundEnabled) {
    sound.play(1);
  }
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
      btn.setAttribute("aria-label", `Color ${colorReference(f)}`);
      btn.title = colorReference(f);
      btn.disabled = f.disponibilidad === "agotado";
      const dot = document.createElement("span");
      dot.style.background = f.hex;
      btn.appendChild(dot);
      btn.addEventListener("click", () => {
        state.activePreset = "";
        if (state.paintMode === "all") {
          state.caps.forEach((cap) => {
            cap.color = f.id;
          });
          syncStudioUI();
          triggerWaveClick();
          if (studioFeedback) studioFeedback.textContent = `Todas las teclas pintadas en ${f.name}.`;
        } else {
          state.caps[state.selectedSlot].color = f.id;
          syncStudioUI();
          preview3d?.press(state.selectedSlot);
          if (studioFeedback) studioFeedback.textContent = `Tecla ${state.selectedSlot + 1} → ${f.name}.`;
        }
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
      btn.setAttribute("aria-label", `Base ${colorReference(b)}`);
      btn.title = colorReference(b);
      btn.disabled = b.disponibilidad === "agotado";
      const dot = document.createElement("span");
      dot.style.background = b.hex;
      btn.appendChild(dot);
      btn.addEventListener("click", () => {
        state.activePreset = "";
        state.baseColor = b.id;
        syncStudioUI();
        if (studioFeedback) studioFeedback.textContent = `Base (cuerpo) cambiada a ${b.name}.`;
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
        if (studioFeedback) studioFeedback.textContent = `Tecla ${state.selectedSlot + 1} → ${s.name}.`;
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
  triggerWaveClick();
  if (studioFeedback) studioFeedback.textContent = `Paleta aplicada: ${preset.name}`;
}

function renderMobileMiniPreview() {
  if (!mobileMiniKeys || !mobileMiniTray) return;
  const base = baseColor(state.baseColor);
  const baseHex = base.hex;
  if (mobileMiniMeta) {
    mobileMiniMeta.textContent = `${state.slots} teclas · Base ${base.name}`;
  }
  mobileMiniTray.style.background = baseHex;
  mobileMiniTray.style.borderColor = inkFor(baseHex) === TINTA_NEGRA ? "rgba(34, 36, 70, 0.2)" : "rgba(255, 255, 255, 0.28)";

  mobileMiniKeys.innerHTML = "";
  state.caps.slice(0, state.slots).forEach((cap, idx) => {
    const col = capColor(cap.color);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `mobile-mini-cap${idx === state.selectedSlot ? " active" : ""}`;
    btn.setAttribute("aria-label", `Tecla ${idx + 1}: ${cap.symbol ? symbolName(cap.symbol) : cap.char} (${col.name})`);
    const ink = inkFor(col.hex);
    btn.style.background = col.hex;
    btn.style.color = ink;
    btn.style.textShadow = ink === TINTA_CLARA ? "0 1px 2px rgba(34, 36, 70, 0.38)" : "none";
    if (cap.symbol && SYMBOL_SVG_PATHS[cap.symbol]) {
      btn.appendChild(makeSvg(SYMBOL_SVG_PATHS[cap.symbol], 14));
    } else {
      btn.textContent = cap.char || "·";
    }
    btn.addEventListener("click", () => {
      state.selectedSlot = idx;
      syncStudioUI();
      if (preview3d?.ready) {
        preview3d.press(idx);
      } else if (state.soundEnabled) {
        sound.play(1);
      }
    });
    mobileMiniKeys.appendChild(btn);
  });
}

function setStyleProfile(profileKey, { randomize = false, preferDefault = false } = {}) {
  const safeKey = STYLE_PROFILES[profileKey] ? profileKey : "neutro";
  state.styleProfile = safeKey;
  try {
    localStorage.setItem(STYLE_STORAGE_KEY, safeKey);
  } catch {
    /* almacenamiento no disponible */
  }
  introGenderCards.forEach((card) => {
    const on = card.dataset.styleProfile === safeKey;
    card.classList.toggle("active", on);
    card.setAttribute("aria-pressed", String(on));
  });
  styleChoicePills.forEach((pill) => {
    const on = pill.dataset.styleChoice === safeKey;
    pill.classList.toggle("active", on);
    pill.setAttribute("aria-pressed", String(on));
  });
  if (randomize) applyRandomPalette({ preferDefault });
}

function syncMobileFloatingSwitch() {
  if (!mobileFloatingSwitch) return;
  const introOpen = Boolean(clickerWorkspace?.classList.contains("is-intro-open"));
  mobileFloatingSwitch.hidden = introOpen;
  if (introOpen) return;
  const is3d = state.mobileView === "3d";
  mobileFloatingSwitch.classList.toggle("is-to-3d", !is3d);
  mobileFloatingSwitch.classList.toggle("is-to-edit", is3d);
  if (mobileFloatingIcon3d) mobileFloatingIcon3d.hidden = is3d;
  if (mobileFloatingIconEdit) mobileFloatingIconEdit.hidden = !is3d;
  if (mobileFloatingSwitchLabel) {
    mobileFloatingSwitchLabel.textContent = is3d ? "Volver a editar" : "Ver mi Clicker en 3D";
  }
}

let mobileViewAnimTimer = 0;
function setMobileView(view, { animate = true } = {}) {
  const nextView = view === "3d" ? "3d" : "edit";
  state.mobileView = nextView;
  if (clickerWorkspace) clickerWorkspace.dataset.mobileView = nextView;
  if (mobileMiniPreview) mobileMiniPreview.hidden = nextView === "3d";

  mobileViewTabs.forEach((tab) => {
    const on = tab.dataset.viewTab === nextView;
    tab.classList.toggle("active", on);
    tab.setAttribute("aria-selected", String(on));
  });
  syncMobileFloatingSwitch();

  if (animate) {
    const targetEl = nextView === "3d" ? studioStageColEl : studioPanelEl;
    if (targetEl) {
      targetEl.classList.remove("pane-enter-right", "pane-enter-left");
      void targetEl.offsetWidth;
      targetEl.classList.add(nextView === "3d" ? "pane-enter-right" : "pane-enter-left");
      window.clearTimeout(mobileViewAnimTimer);
      mobileViewAnimTimer = window.setTimeout(() => {
        targetEl.classList.remove("pane-enter-right", "pane-enter-left");
      }, 260);
    }
  }

  if (window.innerWidth <= 860 && studioSection) {
    const top = studioSection.getBoundingClientRect().top + window.scrollY - 68;
    if (window.scrollY > top + 20) {
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
  }

  if (nextView === "3d") {
    window.requestAnimationFrame(() => {
      preview3d?.resize();
    });
  }
}

let lastRandomSignature = "";

function applyRandomPalette({ preferDefault = false } = {}) {
  const profile = STYLE_PROFILES[state.styleProfile] || STYLE_PROFILES.neutro;
  const capPoolRaw = profile.caps?.length
    ? FILAMENTS.filter((f) => profile.caps.includes(f.id))
    : FILAMENTS;

  const capPool = capPoolRaw.length ? capPoolRaw : FILAMENTS;
  const nextBaseId = state.baseColor === "blanco" ? "negro" : "blanco";
  const curatedPool =
    state.styleProfile === "neutro"
      ? [...STYLE_PROFILES.femenino.combos, ...STYLE_PROFILES.masculino.combos, ...STYLE_PROFILES.neutro.combos]
      : profile.combos;

  let chosenBase = baseColor("blanco");
  let chosenCaps = [];

  if (preferDefault && profile.combos.length > 0) {
    const defCombo = profile.combos[0];
    chosenBase = baseColor(defCombo.base);
    chosenCaps = Array.from({ length: state.slots }, (_, idx) => defCombo.caps[idx % defCombo.caps.length]);
    lastRandomSignature = `${chosenBase.id}:${chosenCaps.join(",")}`;
  } else {
    chosenBase = baseColor(nextBaseId);
    for (let attempt = 0; attempt < 8; attempt += 1) {
      const useCuratedCombo = curatedPool.length > 0 && Math.random() < 0.65;
      if (useCuratedCombo) {
        const combo = curatedPool[Math.floor(Math.random() * curatedPool.length)];
        const isMonochromeInvert = nextBaseId === "negro" && combo.caps.length === 2 && combo.caps[0] === "negro" && combo.caps[1] === "blanco";
        const comboCaps = isMonochromeInvert ? ["blanco", "negro"] : combo.caps;
        chosenCaps = Array.from({ length: state.slots }, (_, idx) => comboCaps[idx % comboCaps.length]);
      } else {
        const pool = [...capPool].sort(() => Math.random() - 0.5);
        const subCount = Math.min(pool.length, 2 + Math.floor(Math.random() * 3));
        const subPool = pool.slice(0, subCount);
        if (Math.random() < 0.5 || subPool.length < 2) {
          chosenCaps = Array.from({ length: state.slots }, (_, idx) => subPool[idx % subPool.length].id);
        } else {
          chosenCaps = [];
          for (let i = 0; i < state.slots; i += 1) {
            const candidates = subPool.filter((f) => i === 0 || f.id !== chosenCaps[i - 1]);
            const picked = (candidates.length ? candidates : subPool)[Math.floor(Math.random() * (candidates.length || subPool.length))];
            chosenCaps.push(picked.id);
          }
        }
      }

      const sig = `${chosenBase.id}:${chosenCaps.join(",")}`;
      if (sig !== lastRandomSignature) {
        lastRandomSignature = sig;
        break;
      }
    }
  }

  state.activePreset = "random";
  state.baseColor = chosenBase.id;
  state.caps.forEach((cap, idx) => {
    if (idx < chosenCaps.length) cap.color = chosenCaps[idx];
  });

  syncStudioUI();
  triggerWaveClick();
  if (studioFeedback) {
    studioFeedback.textContent = `Combinación ${profile.label} (Base ${chosenBase.name}).`;
  }
}

function resizeSlots(newSlots) {
  const clamped = clamp(newSlots, 2, 10);
  while (state.caps.length < clamped) {
    const idx = state.caps.length;
    state.caps.push({
      char: "A",
      symbol: "",
      color: nextColorForSlot(idx),
    });
  }
  state.slots = clamped;
  if (state.selectedSlot >= clamped) state.selectedSlot = clamped - 1;
  if (wordInput) {
    wordInput.value = state.caps
      .slice(0, clamped)
      .map((c) => c.char || "A")
      .join("");
    prevWordChars = Array.from(wordInput.value);
  }
  syncStudioUI();
  preview3d?.press(state.selectedSlot);
}

/* ---------------- Eventos ---------------- */
stepTabs.forEach((tab) => {
  tab.addEventListener("click", () => setActiveStep(tab.dataset.step));
});
gotoStepBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    setActiveStep(btn.dataset.gotoStep);
    if (window.innerWidth <= 860) {
      document.querySelector(".studio-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });
});

wordInput?.addEventListener("input", () => {
  const clean = normalizeWord(wordInput.value);
  const chars = Array.from(clean).slice(0, 10);
  const newSlots = clamp(chars.length || 2, 2, 10);

  while (state.caps.length < newSlots) {
    const idx = state.caps.length;
    state.caps.push({
      char: "A",
      symbol: "",
      color: nextColorForSlot(idx),
    });
  }

  let changedIdx = Math.max(0, chars.length - 1);
  for (let i = 0; i < newSlots; i += 1) {
    if (chars[i]) {
      if (chars[i] !== prevWordChars[i]) changedIdx = i;
      state.caps[i].char = chars[i];
      state.caps[i].symbol = "";
    }
  }
  prevWordChars = chars;

  state.slots = newSlots;
  state.selectedSlot = clamp(changedIdx, 0, newSlots - 1);
  syncStudioUI();
  preview3d?.press(state.selectedSlot);
});

decBtn?.addEventListener("click", () => resizeSlots(state.slots - 1));
incBtn?.addEventListener("click", () => resizeSlots(state.slots + 1));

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
      prevWordChars = Array.from(wordInput.value);
    }
    syncStudioUI();
    preview3d?.press(state.selectedSlot);
  }
});

addSymbolEndBtn?.addEventListener("click", () => {
  if (state.slots < 10) {
    const idx = state.slots;
    if (!state.caps[idx]) {
      state.caps.push({
        char: "A",
        symbol: "heart",
        color: nextColorForSlot(idx),
      });
    } else {
      state.caps[idx].symbol = "heart";
    }
    state.slots += 1;
    state.selectedSlot = idx;
  } else {
    state.selectedSlot = 9;
    state.caps[9].symbol = "heart";
  }
  syncStudioUI();
  if (symbolAccordion) symbolAccordion.open = true;
  preview3d?.press(state.selectedSlot);
  if (studioFeedback) studioFeedback.textContent = "Símbolo añadido al final. Toca otro icono si quieres cambiarlo.";
});

randomPaletteBtn?.addEventListener("click", () => applyRandomPalette());
btn3dRandom?.addEventListener("click", () => applyRandomPalette());

function setPaintMode(mode) {
  const safeMode = mode === "all" || mode === "base" ? mode : "single";
  state.paintMode = safeMode;

  paintModeSingle?.classList.toggle("active", safeMode === "single");
  paintModeSingle?.setAttribute("aria-pressed", String(safeMode === "single"));
  paintModeAll?.classList.toggle("active", safeMode === "all");
  paintModeAll?.setAttribute("aria-pressed", String(safeMode === "all"));
  paintModeBase?.classList.toggle("active", safeMode === "base");
  paintModeBase?.setAttribute("aria-pressed", String(safeMode === "base"));

  const isBase = safeMode === "base";
  if (colorSlotWrap) colorSlotWrap.hidden = isBase;
  if (capColorsBlock) capColorsBlock.hidden = isBase;
  if (baseColorsBlock) baseColorsBlock.hidden = !isBase;

  syncStudioUI();
}
paintModeSingle?.addEventListener("click", () => setPaintMode("single"));
paintModeAll?.addEventListener("click", () => setPaintMode("all"));
paintModeBase?.addEventListener("click", () => setPaintMode("base"));

function syncConfirmModal() {
  const name = resolveDisplayClientName();
  const base = baseColor(state.baseColor);
  const waUrl = `https://wa.me/${VICUNIA_WHATSAPP}?text=${encodeURIComponent(buildWhatsAppMessage())}`;

  if (modalClickerMeta) {
    modalClickerMeta.textContent = `${state.slots} teclas · Base ${base.name} · ${state.qty}`;
  }
  if (modalSendWaBtn) modalSendWaBtn.href = waUrl;
  if (modalSendWaLabel) {
    const count = state.extras.size;
    modalSendWaLabel.textContent = count > 0
      ? `Enviar Clicker + ${count} extra${count > 1 ? "s" : ""} por WhatsApp`
      : "Enviar mi Clicker por WhatsApp";
  }

  if (modalMiniTray && modalMiniKeys) {
    const baseHex = base.hex;
    modalMiniTray.style.background = baseHex;
    modalMiniTray.style.borderColor = inkFor(baseHex) === TINTA_NEGRA
      ? "rgba(34, 36, 70, 0.18)"
      : "rgba(255, 255, 255, 0.25)";
    modalMiniKeys.innerHTML = "";
    state.caps.slice(0, state.slots).forEach((cap) => {
      const col = capColor(cap.color);
      const chip = document.createElement("span");
      chip.className = "modal-mini-cap";
      const ink = inkFor(col.hex);
      chip.style.background = col.hex;
      chip.style.color = ink;
      chip.style.textShadow = ink === TINTA_CLARA ? "0 1px 2px rgba(34, 36, 70, 0.35)" : "none";
      if (cap.symbol && SYMBOL_SVG_PATHS[cap.symbol]) {
        chip.appendChild(makeSvg(SYMBOL_SVG_PATHS[cap.symbol], 14));
      } else {
        chip.textContent = cap.char || "·";
      }
      modalMiniKeys.appendChild(chip);
    });
  }

  if (modalSuggestName) modalSuggestName.textContent = name;
  const q = encodeURIComponent(name);
  if (modalLlaveroLink) modalLlaveroLink.href = `personalizar?tipo=llavero&name=${q}`;
  if (modalLapizLink) modalLapizLink.href = `personalizar?tipo=lapiz&name=${q}`;
  if (modalEsferaLink) modalEsferaLink.href = `personalizar?tipo=esfera&name=${q}`;

  syncProductSvgPreviews(name, {
    pencilText: modalSvgPencilText,
    keychainRing: modalSvgKeychainRing,
    keychainTab: modalSvgKeychainTab,
    keychainHole: modalSvgKeychainHole,
    keychainShadow: modalSvgKeychainShadow,
    keychainText: modalSvgKeychainText,
    globeText: modalSvgGlobeText,
  });

  modalExtraBtns.forEach((btn) => {
    const key = btn.dataset.extraToggle;
    const on = Boolean(key && state.extras.has(key));
    btn.classList.toggle("active", on);
    btn.setAttribute("aria-pressed", String(on));
    btn.textContent = on ? "✓ Sumado" : "+ Sumar";
  });
}

function openConfirmModal() {
  if (!confirmOrderModal) return;
  syncConfirmModal();
  if (typeof confirmOrderModal.showModal === "function") {
    if (!confirmOrderModal.open) confirmOrderModal.showModal();
  } else {
    confirmOrderModal.setAttribute("open", "");
  }
}

function closeConfirmModal() {
  if (!confirmOrderModal) return;
  if (typeof confirmOrderModal.close === "function") {
    if (confirmOrderModal.open) confirmOrderModal.close();
  } else {
    confirmOrderModal.removeAttribute("open");
  }
}

/** El clicker y los extras marcados entran como líneas separadas del pedido. */
function addClickerToOrder() {
  const caps = state.caps.slice(0, state.slots), name = resolveDisplayClientName();
  const label = (cap) => cap.symbol ? symbolName(cap.symbol) : cap.char || "·";
  const extras = [...state.extras].filter((key) => EXTRA_PRODUCTS[key]).map((key) => ({
    producto: EXTRA_PRODUCTS[key].replace(/^\S+ /, ""), nombre: name, detalle: "Colores por coordinar",
    url: `/personalizar?tipo=${key}&name=${encodeURIComponent(name)}`,
  }));
  closeConfirmModal();
  agregarAlPedido({
    producto: "Clicker 3D con nombre", nombre: currentDisplayWord(), url: buildShareUrl(),
    detalle: `${state.slots} teclas · Base ${baseColor(state.baseColor).name} · ${caps.map((cap) => `${label(cap)}: ${capColor(cap.color).name}`).join(", ")}`,
    teclas: caps.map((cap) => [cap.symbol ? SYMBOL_EMOJI[cap.symbol] || "✨" : cap.char || "·", capColor(cap.color).hex]),
  }, ...extras);
}
document.getElementById("addClickerBtn")?.addEventListener("click", addClickerToOrder);
openConfirmModalBtn?.addEventListener("click", openConfirmModal);
closeConfirmModalBtn?.addEventListener("click", closeConfirmModal);
confirmOrderModal?.addEventListener("click", (e) => {
  if (e.target === confirmOrderModal) closeConfirmModal();
});
modalExtraBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const key = btn.dataset.extraToggle;
    if (!key || !EXTRA_PRODUCTS[key]) return;
    if (state.extras.has(key)) state.extras.delete(key);
    else state.extras.add(key);
    syncStudioUI();
  });
});

shareClickerBtn?.addEventListener("click", async () => {
  const shareUrl = buildShareUrl();
  try {
    window.history.replaceState(null, "", shareUrl);
  } catch (_) {
    // sin historial mutable
  }
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(shareUrl);
      if (studioFeedback) studioFeedback.textContent = "Enlace del diseño copiado. Compártelo por WhatsApp.";
      return;
    } catch (_) {
      // fallback debajo
    }
  }
  if (studioFeedback) studioFeedback.textContent = `Comparte este enlace: ${shareUrl}`;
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

async function downloadSnapshot() {
  if (!preview3d) {
    if (studioFeedback) studioFeedback.textContent = "La vista 3D está cargando.";
    return;
  }
  const blob = await preview3d.snapshot({ background: "#F3F0FF" });
  if (!blob) {
    if (studioFeedback) studioFeedback.textContent = "No se pudo capturar la imagen.";
    return;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const slug = state.caps
    .slice(0, state.slots)
    .map((c) => c.char || "x")
    .join("")
    .toLowerCase();
  a.href = url;
  a.download = `vicunia-clicker-${slug || "diseno"}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  if (studioFeedback) studioFeedback.textContent = "Foto PNG descargada.";
}

btn3dSnapshot?.addEventListener("click", downloadSnapshot);
downloadPngBtn?.addEventListener("click", downloadSnapshot);

/* Cámara rápida y dock 3D */
camPills.forEach((pill) => {
  pill.addEventListener("click", () => {
    const mode = pill.dataset.camView || "iso";
    state.camView = mode;
    camPills.forEach((p) => {
      const on = p === pill;
      p.classList.toggle("active", on);
      p.setAttribute("aria-pressed", String(on));
    });
    if (mode === "top" || mode === "front") {
      state.autoRotate = false;
      preview3d?.setAutoRotate(false);
    } else {
      state.autoRotate = true;
      preview3d?.setAutoRotate(true);
    }
    btn3dSpin?.classList.toggle("active", state.autoRotate);
    btn3dSpin?.setAttribute("aria-pressed", String(state.autoRotate));
    preview3d?.setView(mode);
  });
});

btn3dClick?.addEventListener("click", triggerWaveClick);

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

function init3D() {
  if (!canvas3d) return;
  preview3d = new ClickerPreview(canvas3d, {
    sound,
    onReady: () => {
      if (stageLoading) stageLoading.hidden = true;
      fallbackMode = false;
      if (stageFallback) stageFallback.hidden = true;
      preview3d?.select(state.selectedSlot);
    },
    onSelect: (slot) => {
      if (typeof slot === "number" && slot >= 0 && slot < state.slots) {
        state.selectedSlot = slot;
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

window.addEventListener(
  "scroll",
  () => {
    if (mobileWaBar) mobileWaBar.classList.toggle("is-visible", window.scrollY > 420);
  },
  { passive: true }
);

buildStaticPalettes();
setStyleProfile(state.styleProfile);
setActiveStep(1);
setMobileView("edit", { animate: false });

function applyWordFromIntro(rawText) {
  const savedName = saveClientName(rawText);
  const cleanWord = normalizeWord(rawText);
  const chars = Array.from(cleanWord).slice(0, 10);
  if (chars.length < 2) return false;

  while (state.caps.length < chars.length) {
    const idx = state.caps.length;
    state.caps.push({
      char: "A",
      symbol: "",
      color: nextColorForSlot(idx),
    });
  }
  chars.forEach((ch, idx) => {
    state.caps[idx].char = ch;
    state.caps[idx].symbol = "";
  });
  state.slots = chars.length;
  state.selectedSlot = 0;

  if (wordInput) {
    wordInput.value = cleanWord;
    prevWordChars = chars;
  }
  if (savedName && suggestNameHeading) suggestNameHeading.textContent = savedName;
  return true;
}

function updateIntroCopy(rawValue, isFromCache = false) {
  const clean = normalizeWord(rawValue);
  const count = Array.from(clean).length;
  if (introNameCount) introNameCount.textContent = `${count}/10`;
  if (introStartLabel) {
    if (count >= 2) {
      const display = String(rawValue || "").trim() || clean;
      introStartLabel.textContent = isFromCache
        ? `Confirmar y diseñar «${display}»`
        : `Crear Clicker «${clean}»`;
    } else {
      introStartLabel.textContent = "Crear mi Clicker";
    }
  }
}

function finishMobileOnboarding({ applyValues = true } = {}) {
  if (applyValues && introNameInput) {
    const raw = introNameInput.value.trim();
    const ok = applyWordFromIntro(raw);
    if (!ok) {
      if (introError) introError.hidden = false;
      introNameInput.focus();
      return;
    }
    if (introError) introError.hidden = true;
    setStyleProfile(state.styleProfile, { randomize: true, preferDefault: true });
  }
  if (mobileIntroCard) mobileIntroCard.hidden = true;
  if (clickerWorkspace) clickerWorkspace.classList.remove("is-intro-open");
  setMobileView("edit", { animate: false });
  syncSuggestionsVisibility();
  syncStudioUI();
  window.requestAnimationFrame(() => preview3d?.resize());
}

function initMobileOnboarding() {
  if (!mobileIntroCard || !clickerWorkspace) return;

  if (initial.hasExplicitDesign) {
    mobileIntroCard.hidden = true;
    clickerWorkspace.classList.remove("is-intro-open");
    syncMobileFloatingSwitch();
    syncSuggestionsVisibility();
    return;
  }

  const params = new URLSearchParams(window.location.search);
  const fromUrl = sanitizeClientName(params.get("word") || params.get("name") || "");
  const stored = getSavedName();
  const candidate = fromUrl && fromUrl.toUpperCase() !== "VICUNIA"
    ? fromUrl
    : (stored && stored.toUpperCase() !== "VICUNIA" ? stored : "");

  if (candidate) {
    if (introNameInput) introNameInput.value = candidate;
    if (introCachedPill) introCachedPill.hidden = false;
    if (introKickerText) introKickerText.textContent = "¡HOLA DE NUEVO!";
    if (introTitle) introTitle.textContent = `¡Hola! Confirmemos el Clicker de ${candidate}`;
    if (introLead) {
      introLead.textContent = "Ya tenemos tu nombre guardado (puedes editarlo si quieres). Solo elige un estilo de colores y listo:";
    }
    updateIntroCopy(candidate, true);
  } else {
    if (introNameInput) introNameInput.value = "";
    if (introCachedPill) introCachedPill.hidden = true;
    if (introKickerText) introKickerText.textContent = "GUÍA RÁPIDA · 2 PASOS";
    if (introTitle) introTitle.textContent = "¡Armemos tu Clicker 3D!";
    if (introLead) {
      introLead.textContent = "Escribe el nombre y elige un estilo para preparar tu primera combinación al instante.";
    }
    updateIntroCopy("", false);
  }

  mobileIntroCard.hidden = false;
  clickerWorkspace.classList.add("is-intro-open");
  syncMobileFloatingSwitch();
  syncSuggestionsVisibility();
}

function setupMobileSwipe() {
  const attachHorizontalSwipe = (el, { minDistance = 42, ratio = 1.25, allowFromInput = false, onSwipe }) => {
    if (!el) return;
    let startX = 0;
    let startY = 0;
    let tracking = false;

    el.addEventListener(
      "touchstart",
      (e) => {
        if (window.innerWidth > 860 || e.touches.length !== 1) return;
        const target = e.target;
        if (!allowFromInput && target?.closest?.("input, textarea, select")) return;
        if (target?.closest?.("#clicker3dCanvas, .stage-dock")) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        tracking = true;
      },
      { passive: true }
    );

    el.addEventListener(
      "touchend",
      (e) => {
        if (!tracking || !e.changedTouches.length) return;
        tracking = false;
        const dx = e.changedTouches[0].clientX - startX;
        const dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) >= minDistance && Math.abs(dx) > Math.abs(dy) * ratio) {
          onSwipe(dx);
        }
      },
      { passive: true }
    );
  };

  attachHorizontalSwipe(mobileMiniPreview, {
    minDistance: 42,
    ratio: 1.25,
    onSwipe: () => {
      if (state.mobileView === "edit") setMobileView("3d");
    },
  });

  attachHorizontalSwipe(studioPanelEl, {
    minDistance: 52,
    ratio: 1.35,
    onSwipe: () => {
      if (state.mobileView === "edit") setMobileView("3d");
    },
  });

  [mobileViewBar, stageTopEl, mobileBackToEditBar, mobileFloatingSwitch].forEach((zone) => {
    attachHorizontalSwipe(zone, {
      minDistance: 42,
      ratio: 1.25,
      onSwipe: () => {
        if (state.mobileView === "3d") setMobileView("edit");
        else if (state.mobileView === "edit" && (zone === mobileViewBar || zone === mobileFloatingSwitch)) {
          setMobileView("3d");
        }
      },
    });
  });

  // Gesto rápido desde el borde izquierdo en Vista 3D para regresar a editar sin estorbar OrbitControls
  let edgeStartX = 0;
  let edgeStartY = 0;
  let edgeTracking = false;
  document.addEventListener(
    "touchstart",
    (e) => {
      if (window.innerWidth > 860 || state.mobileView !== "3d" || e.touches.length !== 1) return;
      const x = e.touches[0].clientX;
      if (x > 38) return;
      edgeStartX = x;
      edgeStartY = e.touches[0].clientY;
      edgeTracking = true;
    },
    { passive: true }
  );
  document.addEventListener(
    "touchend",
    (e) => {
      if (!edgeTracking || !e.changedTouches.length) return;
      edgeTracking = false;
      const dx = e.changedTouches[0].clientX - edgeStartX;
      const dy = e.changedTouches[0].clientY - edgeStartY;
      if (dx >= 42 && Math.abs(dx) > Math.abs(dy) * 1.25 && state.mobileView === "3d") {
        setMobileView("edit");
      }
    },
    { passive: true }
  );
}

introNameInput?.addEventListener("input", () => {
  const cleanCount = Array.from(normalizeWord(introNameInput.value)).length;
  updateIntroCopy(introNameInput.value, false);
  if (introCachedPill && !introNameInput.value.trim()) introCachedPill.hidden = true;
  if (introError && cleanCount >= 2) introError.hidden = true;
});

introNameInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    e.preventDefault();
    finishMobileOnboarding({ applyValues: true });
  }
});

introGenderCards.forEach((card) => {
  card.addEventListener("click", () => {
    setStyleProfile(card.dataset.styleProfile || "neutro");
  });
});

styleChoicePills.forEach((pill) => {
  pill.addEventListener("click", () => {
    const nextKey = pill.dataset.styleChoice || "neutro";
    const isSwitching = nextKey !== state.styleProfile;
    setStyleProfile(nextKey, { randomize: true, preferDefault: isSwitching });
  });
});

introStartBtn?.addEventListener("click", () => finishMobileOnboarding({ applyValues: true }));
introSkipBtn?.addEventListener("click", () => finishMobileOnboarding({ applyValues: false }));

mobileViewTabs.forEach((tab) => {
  tab.addEventListener("click", () => setMobileView(tab.dataset.viewTab));
});
mobileOpen3dBtn?.addEventListener("click", () => setMobileView("3d"));
mobileBackEditBtn?.addEventListener("click", () => setMobileView("edit"));
mobileFloatingSwitch?.addEventListener("click", () => {
  setMobileView(state.mobileView === "edit" ? "3d" : "edit");
});

window.addEventListener("resize", () => {
  if (clickerWorkspace?.classList.contains("is-intro-open")) return;
  if (window.innerWidth > 860 || state.mobileView === "3d") {
    preview3d?.resize();
  }
});

setupMobileSwipe();
initMobileOnboarding();
syncStudioUI();
init3D();
loadPalette({ material: "PLA" }).then((loaded) => { if (loaded) { buildStaticPalettes(); syncStudioUI(); } });
