/** Ventana «Leer color con foto». La foto se procesa en el dispositivo y nunca se sube. */
import { samplePatch, readColor, nearestColors } from "./color-lab.js?v=1";

const MAX_SIDE = 1400;
const STEP_TEXT = {
  paper: "Paso 1 de 2 · Toca la hoja blanca, cerca del filamento",
  filament: "Paso 2 de 2 · Toca el color del filamento",
};
const LEVEL_TEXT = { good: "Buena lectura", fair: "Lectura aproximada", poor: "Mejor repite la foto" };

export function setupColorLab({ getColors, onUse }) {
  const $ = (id) => document.getElementById(id);
  const dialog = $("colorLab"), canvas = $("labCanvas"), loupe = $("labLoupe");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  let image = null, mode = "paper", points = {}, result = null, excludeId = null, loading = 0;

  const radius = () => Math.max(5, Math.min(image.width, image.height) * 0.022);

  function draw() {
    if (!image) return;
    context.putImageData(image, 0, 0);
    const scale = canvas.width / (canvas.clientWidth || canvas.width);
    for (const [key, point] of Object.entries(points)) {
      const active = key === mode;
      for (const [color, width] of [["#1A1C33", 5], ["#FFFFFF", active ? 3 : 2]]) {
        context.beginPath(); context.arc(point.x, point.y, Math.max(radius(), 11 * scale), 0, Math.PI * 2);
        context.strokeStyle = color; context.lineWidth = width * scale; context.stroke();
      }
      context.font = `700 ${13 * scale}px sans-serif`; context.textAlign = "center";
      const label = key === "paper" ? "Papel" : "Filamento";
      const above = point.y > 40 * scale;
      const y = point.y + (above ? -20 : 31) * scale;
      const x = Math.min(canvas.width - 36 * scale, Math.max(36 * scale, point.x));
      context.lineWidth = 4 * scale; context.strokeStyle = "#1A1C33"; context.strokeText(label, x, y);
      context.fillStyle = "#FFFFFF"; context.fillText(label, x, y);
    }
  }

  function setMode(next) {
    mode = next;
    $("labStep").textContent = STEP_TEXT[next];
    $("labPaper").setAttribute("aria-pressed", String(next === "paper"));
    $("labFilament").setAttribute("aria-pressed", String(next === "filament"));
    draw();
  }

  function measure() {
    const sample = (point) => point && samplePatch(image, point.x, point.y, radius());
    const filament = sample(points.filament);
    result = filament ? readColor(filament, sample(points.paper)) : null;
    $("labResult").hidden = !result; $("labUse").disabled = !result;
    if (!result) return;
    $("labSwatch").style.backgroundColor = result.hex;
    $("labRaw").style.backgroundColor = result.raw;
    $("labHex").textContent = result.hex;
    $("labQuality").textContent = LEVEL_TEXT[result.level]; $("labQuality").dataset.level = result.level;
    $("labNotes").textContent = result.notes.join(" ");
    const near = nearestColors(result.hex, getColors().filter((c) => c.id !== excludeId), 1)[0];
    $("labNear").textContent = near && near.distance < 6 ? `Ya tienes uno muy parecido: ${near.color.nombre} (${near.color.hex}).` : "";
  }

  function place(x, y) {
    points[mode] = { x: Math.min(image.width - 1, Math.max(0, x)), y: Math.min(image.height - 1, Math.max(0, y)) };
    draw(); measure();
  }

  function drawLoupe(point) {
    const lens = loupe.getContext("2d"), span = radius() * 5;
    lens.imageSmoothingEnabled = false; lens.clearRect(0, 0, loupe.width, loupe.height);
    lens.drawImage(canvas, point.x - span / 2, point.y - span / 2, span, span, 0, 0, loupe.width, loupe.height);
    loupe.dataset.side = point.x > image.width / 2 ? "left" : "right";
    loupe.hidden = false;
  }

  const toImage = (event) => {
    const box = canvas.getBoundingClientRect();
    return [(event.clientX - box.left) * canvas.width / box.width, (event.clientY - box.top) * canvas.height / box.height];
  };
  let dragging = false;
  canvas.addEventListener("pointerdown", (event) => {
    if (!image) return;
    dragging = true; canvas.setPointerCapture(event.pointerId);
    place(...toImage(event)); drawLoupe(points[mode]);
  });
  canvas.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    place(...toImage(event)); drawLoupe(points[mode]);
  });
  canvas.addEventListener("pointerup", () => {
    if (!dragging) return;
    dragging = false; loupe.hidden = true;
    if (mode === "paper" && !points.filament) setMode("filament");
  });
  canvas.addEventListener("pointercancel", () => { dragging = false; loupe.hidden = true; });
  canvas.addEventListener("keydown", (event) => {
    const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
    if (!image) return;
    if (event.key === "Enter" && mode === "paper") {
      if (!points.paper) place(image.width / 2, image.height / 2);
      setMode("filament"); event.preventDefault(); return;
    }
    if (!move) return;
    event.preventDefault();
    const point = points[mode] || { x: image.width / 2, y: image.height / 2 };
    const step = radius() * (event.shiftKey ? 3 : 1);
    place(point.x + move[0] * step, point.y + move[1] * step);
  });

  function reset() {
    loading++; image = null; points = {}; result = null; dragging = false; loupe.hidden = true;
    $("labStart").hidden = false; $("labWork").hidden = true; $("labError").hidden = true; $("labUse").disabled = true;
    $("labResult").hidden = true; $("labCamera").value = ""; $("labGallery").value = "";
  }

  async function load(file) {
    if (!file) return;
    reset(); const ticket = loading;
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      if (ticket !== loading) { bitmap.close(); return; }
      const ratio = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * ratio)); canvas.height = Math.max(1, Math.round(bitmap.height * ratio));
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height); bitmap.close();
      image = context.getImageData(0, 0, canvas.width, canvas.height);
      $("labStart").hidden = true; $("labWork").hidden = false;
      setMode("paper"); canvas.focus({ preventScroll: true });
    } catch {
      if (ticket !== loading) return;
      $("labError").textContent = "No se pudo abrir esa foto. Usa JPG, PNG o WebP."; $("labError").hidden = false;
    }
  }
  for (const id of ["labCamera", "labGallery"]) $(id).addEventListener("change", (event) => load(event.target.files[0]));
  $("labPaper").addEventListener("click", () => setMode("paper"));
  $("labFilament").addEventListener("click", () => setMode("filament"));
  $("labRetry").addEventListener("click", reset);
  $("labClose").addEventListener("click", () => dialog.close());
  $("labUse").addEventListener("click", () => { if (!result) return; const { hex } = result; dialog.close(); onUse(hex); });
  dialog.addEventListener("close", reset);
  window.addEventListener("resize", draw);

  return { open(currentId = null) { reset(); excludeId = currentId; dialog.showModal(); } };
}
