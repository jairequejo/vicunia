import { capColor, inkFor, normalizeWord } from "./js/clicker/palette.js?v=7";
import { sound } from "./js/clicker/sound.js";
import { getSavedName, saveClientName } from "./js/shared-name.js?v=2";

const VICUNIA_WHATSAPP = "51907677175";
const MODELS_DATA_URL = "data/modelos.json";
const STORAGE_BASE = "";

const GALLERY_ICONS = {
  sparkles:
    '<path d="M11.017 2.814a1 1 0 0 1 1.966 0l1.051 5.558a2 2 0 0 0 1.594 1.594l5.558 1.051a1 1 0 0 1 0 1.966l-5.558 1.051a2 2 0 0 0-1.594 1.594l-1.051 5.558a1 1 0 0 1-1.966 0l-1.051-5.558a2 2 0 0 0-1.594-1.594l-5.558-1.051a1 1 0 0 1 0-1.966l5.558-1.051a2 2 0 0 0 1.594-1.594z"/><path d="M20 2v4"/><path d="M22 4h-4"/><circle cx="4" cy="20" r="2"/>',
  layers:
    '<path d="M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"/><path d="M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"/><path d="M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"/>',
  "key-round":
    '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
  store:
    '<path d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5"/><path d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244"/><path d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05"/>',
};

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

/* ---------------- Taller Vivo: Nombre reactivo + Paletas + Sonido mecánico + Cross-Sell ---------------- */
const DEMO_STYLE_PALETTES = {
  femenino: ["lila", "celeste", "amarillo-girasol"],
  masculino: ["rojo", "azul", "verde"],
  neutro: ["negro", "blanco"],
};
const RANDOM_POOL = ["lila", "celeste", "amarillo-girasol", "rojo", "azul", "verde", "naranja", "fucsia"];

const heroNameInput = document.getElementById("heroNameInput");
const heroPrimaryCta = document.getElementById("heroPrimaryCta");
const heroPrimaryCtaLabel = document.getElementById("heroPrimaryCtaLabel");
const heroSecondaryCta = document.getElementById("heroSecondaryCta");
const heroSecondaryCtaLabel = document.getElementById("heroSecondaryCtaLabel");
const heroClickerLiveBadge = document.getElementById("heroClickerLiveBadge");
const demoKeycapsEl = document.getElementById("demoKeycaps");
const demoSoundToggle = document.getElementById("demoSoundToggle");
const demoSoundLabel = document.getElementById("demoSoundLabel");
const promoOpenStudioBtn = document.getElementById("promoOpenStudioBtn");
const crossSellWord = document.getElementById("crossSellWord");
const crossSellClicker = document.getElementById("crossSellClicker");
const crossSellLlavero = document.getElementById("crossSellLlavero");
const crossSellLapiz = document.getElementById("crossSellLapiz");

let liveSoundOn = true;
let liveStyleKey = "femenino";
try {
  const savedStyle = localStorage.getItem("vicunia.styleProfile.v1") || "";
  if (DEMO_STYLE_PALETTES[savedStyle]) liveStyleKey = savedStyle;
} catch {
  /* ignore */
}

let customPaletteSeq = null;

function activePalette() {
  if (customPaletteSeq && customPaletteSeq.length) return customPaletteSeq;
  return DEMO_STYLE_PALETTES[liveStyleKey] || DEMO_STYLE_PALETTES.femenino;
}

function getEffectiveWord() {
  const raw = heroNameInput ? heroNameInput.value : getSavedName();
  const norm = normalizeWord(raw);
  return norm.length >= 2 ? norm.slice(0, 10) : "";
}

function getDisplayWord() {
  return getEffectiveWord() || "VICUNIA";
}

function buildClickerUrl(word, palette) {
  const params = new URLSearchParams();
  if (word) params.set("word", word);
  params.set("base", "blanco");
  params.set("caps", palette.join(","));
  return `clicker?${params.toString()}`;
}

function buildPersonalizarUrl(tipo, word) {
  const params = new URLSearchParams();
  params.set("tipo", tipo);
  if (word) params.set("name", word);
  return `personalizar?${params.toString()}`;
}

function playMechanicalClick() {
  if (!liveSoundOn) return;
  try {
    sound.setEnabled(true);
    sound.play(0.95);
  } catch {
    /* ignore audio errors in restricted/headless contexts */
  }
}

function renderDemoKeycaps() {
  if (!demoKeycapsEl) return;
  const displayWord = getDisplayWord();
  const chars = Array.from(displayWord).slice(0, 10);
  const palette = activePalette();

  demoKeycapsEl.style.setProperty("--demo-count", String(chars.length));
  demoKeycapsEl.dataset.dense = chars.length >= 8 ? "true" : "false";
  demoKeycapsEl.setAttribute("aria-label", `Vista previa interactiva de Clicker ${displayWord}`);
  demoKeycapsEl.innerHTML = "";

  chars.forEach((ch, idx) => {
    const col = capColor(palette[idx % palette.length]);
    const ink = inkFor(col.hex);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "demo-key";
    btn.textContent = ch;
    btn.setAttribute("aria-label", `Tecla ${ch}, color ${col.name}. Toca para probar sonido.`);
    btn.style.background = col.hex;
    btn.style.color = ink;
    btn.style.textShadow = ink === "#FFFDF8" ? "0 1px 2px rgba(34, 36, 70, 0.35)" : "none";
    btn.addEventListener("click", () => {
      btn.classList.remove("is-pressed");
      void btn.offsetWidth;
      btn.classList.add("is-pressed");
      playMechanicalClick();
      window.setTimeout(() => btn.classList.remove("is-pressed"), 180);
    });
    demoKeycapsEl.appendChild(btn);
  });
}

function syncWorkshopUI({ persistName = false } = {}) {
  const customWord = getEffectiveWord();
  const displayWord = customWord || "VICUNIA";
  const palette = activePalette();
  const clickerHref = buildClickerUrl(customWord, palette);

  if (persistName && customWord) {
    saveClientName(customWord);
  }

  // Hero possessive CTAs (IKEA Effect)
  if (heroPrimaryCta) heroPrimaryCta.href = clickerHref;
  if (heroPrimaryCtaLabel) {
    heroPrimaryCtaLabel.textContent = customWord ? `Ver «${customWord}» en 3D` : "Diseñar Clicker 3D";
  }
  if (heroSecondaryCta) {
    heroSecondaryCta.href = customWord ? buildPersonalizarUrl("llavero", customWord) : "#catalogo";
  }
  if (heroSecondaryCtaLabel) {
    heroSecondaryCtaLabel.textContent = customWord ? "Ver en llavero o lápiz" : "Explorar catálogo";
  }
  if (heroClickerLiveBadge) {
    heroClickerLiveBadge.textContent = customWord
      ? `${customWord} · ${customWord.length} teclas`
      : "Clickers 2–10 teclas";
  }

  // Quick sample chip active state
  document.querySelectorAll("[data-hero-sample]").forEach((chip) => {
    const active = customWord !== "" && normalizeWord(chip.dataset.heroSample) === customWord;
    chip.classList.toggle("is-active", active);
    chip.setAttribute("aria-pressed", String(active));
  });

  // Palette buttons active state
  document.querySelectorAll("[data-demo-palette]").forEach((btn) => {
    const key = btn.dataset.demoPalette || "";
    const active = customPaletteSeq ? key === "random" : key === liveStyleKey;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-pressed", String(active));
  });

  // Workshop studio CTA & cross-sell strip
  if (promoOpenStudioBtn) promoOpenStudioBtn.href = clickerHref;
  if (crossSellWord) crossSellWord.textContent = displayWord;
  if (crossSellClicker) crossSellClicker.href = clickerHref;
  if (crossSellLlavero) crossSellLlavero.href = buildPersonalizarUrl("llavero", customWord);
  if (crossSellLapiz) crossSellLapiz.href = buildPersonalizarUrl("lapiz", customWord);

  renderDemoKeycaps();
}

function initWorkshop() {
  const saved = getSavedName();
  const savedNorm = normalizeWord(saved);
  if (heroNameInput && savedNorm.length >= 2 && savedNorm !== "VICUNIA") {
    heroNameInput.value = savedNorm.slice(0, 10);
  }

  heroNameInput?.addEventListener("input", () => {
    syncWorkshopUI({ persistName: true });
  });

  document.querySelectorAll("[data-hero-sample]").forEach((chip) => {
    chip.addEventListener("click", () => {
      if (!heroNameInput) return;
      heroNameInput.value = chip.dataset.heroSample || "";
      playMechanicalClick();
      syncWorkshopUI({ persistName: true });
    });
  });

  document.querySelectorAll("[data-demo-palette]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.demoPalette || "femenino";
      if (key === "random") {
        const shuffled = [...RANDOM_POOL].sort(() => Math.random() - 0.5);
        customPaletteSeq = shuffled.slice(0, 4);
      } else if (DEMO_STYLE_PALETTES[key]) {
        customPaletteSeq = null;
        liveStyleKey = key;
        try {
          localStorage.setItem("vicunia.styleProfile.v1", key);
        } catch {
          /* ignore */
        }
      }
      playMechanicalClick();
      syncWorkshopUI({ persistName: false });
    });
  });

  demoSoundToggle?.addEventListener("click", () => {
    liveSoundOn = !liveSoundOn;
    sound.setEnabled(liveSoundOn);
    demoSoundToggle.setAttribute("aria-pressed", String(liveSoundOn));
    if (demoSoundLabel) {
      demoSoundLabel.textContent = liveSoundOn ? "Sonido clic: Sí" : "Silenciado";
    }
    if (liveSoundOn) playMechanicalClick();
  });

  syncWorkshopUI({ persistName: false });
}

initWorkshop();

/* ---------------- Comparador Antes / Después (De foto real a figura 3D) ---------------- */
const BA_PETS = {
  dorado: {
    beforeSrc: "assets/fotos/real-golden.webp",
    beforeAlt: "Fotografía real original del perrito dorado enviada por el cliente",
    afterSrc: "assets/fotos/estudio-perrito-dorado.webp",
    afterAlt: "Figura 3D física personalizada del perrito dorado terminada por VICUNIA",
    label: "Perrito dorado",
  },
  bicolor: {
    beforeSrc: "assets/fotos/real-blackwhite.webp",
    beforeAlt: "Fotografía real original del perrito bicolor enviada por el cliente",
    afterSrc: "assets/fotos/estudio-perrito-bicolor.webp",
    afterAlt: "Figura 3D física personalizada del perrito bicolor terminada por VICUNIA",
    label: "Perrito bicolor",
  },
};

function initBeforeAfterSlider() {
  const slider = document.getElementById("baSlider");
  const range = document.getElementById("baRange");
  const beforeImg = document.getElementById("baBeforeImg");
  const afterImg = document.getElementById("baAfterImg");
  const compareQuoteBtn = document.getElementById("compareQuoteBtn");
  if (!slider || !range) return;

  const setPos = (val) => {
    const clamped = Math.max(5, Math.min(95, Number(val) || 50));
    slider.style.setProperty("--pos", `${clamped}%`);
    range.value = String(Math.round(clamped));
  };

  range.addEventListener("input", () => setPos(range.value));

  document.querySelectorAll("[data-ba-pet]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const petKey = btn.dataset.baPet || "dorado";
      const pet = BA_PETS[petKey];
      if (!pet) return;
      if (beforeImg) {
        beforeImg.src = pet.beforeSrc;
        beforeImg.alt = pet.beforeAlt;
      }
      if (afterImg) {
        afterImg.src = pet.afterSrc;
        afterImg.alt = pet.afterAlt;
      }
      document.querySelectorAll("[data-ba-pet]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      setPos(50);
    });
  });

  compareQuoteBtn?.addEventListener("click", () => {
    if (lineSelect) lineSelect.value = "Vicunia Personas (B2C)";
    if (familySelect) familySelect.value = "Mascotas 3D desde foto";
    if (detailsInput) {
      detailsInput.value = "Quiero cotizar una figura 3D de mi mascota desde foto. ";
    }
    document.getElementById("cotizar")?.scrollIntoView({ behavior: "smooth" });
    window.setTimeout(() => detailsInput?.focus(), 350);
  });

  setPos(range.value);
}

/* ---------------- Catálogo Curado Editorial V2 (modelos.json) ---------------- */
const galleryGrid = document.getElementById("galleryGrid");
const galleryFilters = document.getElementById("galleryFilters");
const lineSelect = document.getElementById("lineSelect");
const familySelect = document.getElementById("familySelect");
const detailsInput = document.getElementById("detailsInput");
let loadedModels = [];

initBeforeAfterSlider();

function mapCategoryToQuote(item) {
  if (item.categoria === "Empresas") return "Señalética y displays para negocios";
  if (item.categoria === "Souvenirs y Eventos" || item.categoria === "Eventos y Primera Comunión") {
    const nameLower = (item.nombre || "").toLowerCase();
    if (nameLower.includes("cumplea") || nameLower.includes("baby") || nameLower.includes("xv")) {
      return "Souvenirs de Cumpleaños / Baby Shower";
    }
    return "Souvenirs de Bautizo / Primera Comunión";
  }
  if (item.categoria === "Llaveros y Clickers") return "Llaveros y Clickers por lote";
  return "Mascotas 3D desde foto";
}

function setActiveCategoryFilter(cat) {
  galleryFilters?.querySelectorAll(".filter-btn").forEach((btn) => {
    const active = (btn.dataset.cat || "all") === cat;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  renderGallery(cat);
}

function buildActionControl(item) {
  if (item.piece === "clicker") {
    const a = document.createElement("a");
    a.className = "model-btn";
    const word = getEffectiveWord();
    a.href = buildClickerUrl(word, activePalette());
    a.innerHTML = "<span>Abrir Estudio 3D</span>";
    a.appendChild(makeSvg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', 15));
    return a;
  }
  if (item.enlace) {
    const a = document.createElement("a");
    a.className = "model-btn";
    a.href = item.enlace;
    const span = document.createElement("span");
    span.textContent = item.cta_label || "Ver detalles";
    a.append(span, makeSvg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', 15));
    return a;
  }
  const btn = document.createElement("button");
  btn.className = "model-btn";
  btn.type = "button";
  const span = document.createElement("span");
  span.textContent = item.cta_label || "Cotizar ahora";
  btn.append(span, makeSvg('<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', 15));
  btn.addEventListener("click", () => {
    if (lineSelect) {
      lineSelect.value = item.linea?.includes("Empresas")
        ? "Vicunia Empresas (Lotes B2B)"
        : "Vicunia Personas (B2C)";
    }
    if (familySelect) familySelect.value = mapCategoryToQuote(item);
    if (detailsInput) detailsInput.value = `Me interesa: ${item.nombre}. `;
    document.getElementById("cotizar")?.scrollIntoView({ behavior: "smooth" });
    window.setTimeout(() => detailsInput?.focus(), 350);
  });
  return btn;
}

function renderGallery(category = "all") {
  if (!galleryGrid) return;
  const items = category === "all" ? loadedModels : loadedModels.filter((m) => m.categoria === category);
  galleryGrid.innerHTML = "";

  items.forEach((item) => {
    const card = document.createElement("article");
    const hasPhoto = Boolean(item.imagen);
    card.className = hasPhoto ? "model-card model-card-photo" : "model-card model-card-spec";

    if (hasPhoto) {
      const media = document.createElement("div");
      const isClickerRender = item.piece === "clicker";
      const isSquare = item.width && item.height && item.width === item.height;
      media.className = isClickerRender
        ? "model-media model-media-contain"
        : isSquare
          ? "model-media model-media-square"
          : "model-media";
      const img = document.createElement("img");
      img.src = STORAGE_BASE ? `${STORAGE_BASE.replace(/\/$/, "")}/${item.imagen}` : item.imagen;
      img.alt = item.nombre;
      img.loading = "lazy";
      if (item.width && item.height) {
        img.width = item.width;
        img.height = item.height;
      }
      media.appendChild(img);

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
      body.append(h3, p, buildActionControl(item));
      card.append(media, body);
    } else {
      const specHead = document.createElement("div");
      specHead.className = "model-spec-head";
      const iconBox = document.createElement("span");
      iconBox.className = "model-spec-icon";
      iconBox.appendChild(makeSvg(GALLERY_ICONS[item.icono] || GALLERY_ICONS.sparkles, 22));
      specHead.appendChild(iconBox);

      const body = document.createElement("div");
      body.className = "model-body";
      const cat = document.createElement("span");
      cat.className = "model-spec-cat-inline";
      cat.textContent = item.categoria;
      const h3 = document.createElement("h3");
      h3.textContent = item.nombre;
      const p = document.createElement("p");
      p.textContent = item.personalizable || item.descripcion;

      const footer = document.createElement("div");
      footer.className = "model-spec-footer";
      const scale = document.createElement("span");
      scale.className = "model-spec-scale";
      scale.textContent = item.tiempo_aprox || "A pedido";
      footer.append(scale, buildActionControl(item));

      body.append(cat, h3, p, footer);
      card.append(specHead, body);
    }

    galleryGrid.appendChild(card);
  });
}

galleryFilters?.querySelectorAll(".filter-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    setActiveCategoryFilter(btn.dataset.cat || "all");
  });
});

document.querySelectorAll("[data-occasion-cat]").forEach((btn) => {
  btn.addEventListener("click", () => {
    const cat = btn.dataset.occasionCat || "all";
    setActiveCategoryFilter(cat);
    document.getElementById("catalogo")?.scrollIntoView({ behavior: "smooth" });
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

/* ---------------- Cotizador rápido WhatsApp ---------------- */
const quoteForm = document.getElementById("quoteForm");
const quoteFeedback = document.getElementById("quoteFeedback");
function setQuoteFeedback(message, isError = false) {
  if (!quoteFeedback) return;
  quoteFeedback.hidden = false;
  quoteFeedback.classList.toggle("is-error", isError);
  quoteFeedback.textContent = message;
}

quoteForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  const desc = detailsInput?.value.trim() || "";
  if (desc.length < 4) {
    setQuoteFeedback("Escribe brevemente qué deseas personalizar antes de enviar.", true);
    detailsInput?.focus();
    return;
  }
  const lines = [
    "Hola VICUNIA, quiero cotizar:",
    `- Línea: ${lineSelect?.value || "Vicunia Personas (B2C)"}`,
    `- Tipo: ${familySelect?.value || "Personalizado"}`,
    `- Cantidad: ${document.getElementById("qtySelect")?.value || "1 – 11 unidades"}`,
  ];
  const dateVal = document.getElementById("eventDate")?.value;
  if (dateVal) lines.push(`- Fecha estimada: ${dateVal}`);
  lines.push(`- Detalle: ${desc}`);
  setQuoteFeedback("Abriendo WhatsApp con tu cotización lista…");
  window.open(
    `https://wa.me/${VICUNIA_WHATSAPP}?text=${encodeURIComponent(lines.join("\n"))}`,
    "_blank",
    "noopener,noreferrer"
  );
});

/* ---------------- Barra móvil al scrollear ---------------- */
const mobileWaBar = document.getElementById("mobileWaBar");
window.addEventListener(
  "scroll",
  () => {
    if (mobileWaBar) mobileWaBar.classList.toggle("is-visible", window.scrollY > 420);
  },
  { passive: true }
);

/* ---------------- Scroll Reveal Fallback ---------------- */
function initRevealFallback() {
  if (typeof CSS !== "undefined" && CSS.supports?.("animation-timeline: view()")) return;
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const items = document.querySelectorAll(".reveal-item");
  if (!items.length || typeof IntersectionObserver === "undefined") return;

  items.forEach((el) => el.classList.add("reveal-js"));
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  items.forEach((el) => io.observe(el));
}

initRevealFallback();
loadGallery();
