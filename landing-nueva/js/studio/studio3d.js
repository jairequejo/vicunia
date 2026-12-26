/**
 * Visor 3D multipieza para VICUNIA (un único contexto WebGL).
 * Soporta:
 *  - 'lapiz'  : Nombres atravesados por un lápiz (motor pencil-geo.js)
 *  - 'llavero': Solo el nombre en relieve + fondo/sombra redondeada + hueco lateral
 *  - 'esfera' : Bola de nieve / esfera navideña con aro, ojal, 4 copos y nombre central
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { engine } from './pencil-geo.js?v=2';

const PEN_COLOR = '#f5c542';

function splitFrontBack(triangles) {
  const front = [];
  const back = [];
  const world = (v) => [v[0], v[2], -v[1]];

  for (let i = 0; i < triangles.length; i += 3) {
    const a = world(triangles[i]);
    const b = world(triangles[i + 1]);
    const c = world(triangles[i + 2]);

    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;

    const isFront = nz > 0.25;
    const push = (arr, pt, dz) => arr.push(pt[0], pt[1], pt[2] + dz);

    if (isFront) {
      push(front, a, 0.55);
      push(front, b, 0.55);
      push(front, c, 0.55);
    }
    push(back, a, 0);
    push(back, b, 0);
    push(back, c, 0);
  }
  return { front, back };
}

function jscadToBufferGeometry(geom3, swapYZ = false) {
  const tris = engine.triangulos(geom3);
  const f = new Float32Array(tris.length * 3);
  for (let i = 0; i < tris.length; i += 1) {
    const v = tris[i];
    if (swapYZ) {
      f[i * 3] = v[0];
      f[i * 3 + 1] = v[2];
      f[i * 3 + 2] = -v[1];
    } else {
      f[i * 3] = v[0];
      f[i * 3 + 1] = v[1];
      f[i * 3 + 2] = v[2];
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(f, 3));
  geo.computeVertexNormals();
  return geo;
}

function shapeFromPolygon(outer, holes = []) {
  const shape = new THREE.Shape();
  if (!outer || outer.length < 3) return null;
  shape.moveTo(outer[0][0], outer[0][1]);
  for (let i = 1; i < outer.length; i += 1) {
    shape.lineTo(outer[i][0], outer[i][1]);
  }
  shape.closePath();
  holes.forEach((h) => {
    if (!h || h.length < 3) return;
    const path = new THREE.Path();
    path.moveTo(h[0][0], h[0][1]);
    for (let i = 1; i < h.length; i += 1) {
      path.lineTo(h[i][0], h[i][1]);
    }
    path.closePath();
    shape.holes.push(path);
  });
  return shape;
}

function makeCapsuleRectMesh(x1, y1, x2, y2, halfWidth, depth, material) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  if (len < 0.01) return null;
  const angle = Math.atan2(dy, dx);
  const geo = new THREE.BoxGeometry(len + halfWidth * 1.4, halfWidth * 2, depth);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set((x1 + x2) / 2, (y1 + y2) / 2, depth / 2);
  mesh.rotation.z = angle;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export class MultiPiecePreview {
  constructor(canvas, options = {}) {
    this.canvas = canvas;
    this.onReady = options.onReady || (() => {});
    this.onError = options.onError || (() => {});
    this.onStats = options.onStats || (() => {});

    this.state = {
      piece: 'llavero',
      name: 'VICUNIA',
      primaryColor: '#F0357E',
      secondaryColor: '#FFFDF8',
      twoTone: true,
      showPen: true,
      tube: false,
    };

    this.ready = false;
    this.autoRotate = false;
    this.viewMode = 'iso';
    this.rafId = 0;
    this.disposed = false;
    this.groundY = -28;
    this._buildKey = '';

    this._onResize = this._onResize.bind(this);
    this._loop = this._loop.bind(this);
  }

  init() {
    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas: this.canvas,
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
        powerPreference: 'high-performance',
      });
    } catch {
      this.onError('webgl');
      return;
    }

    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.envTex;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    this.scene.add(new THREE.HemisphereLight(0xffffff, 0xb9a7fc, 0.72));

    const key = new THREE.DirectionalLight(0xffffff, 1.05);
    key.position.set(70, 140, 110);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -120, right: 120, top: 120, bottom: -120, near: 10, far: 500 });
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    const fill = new THREE.DirectionalLight(0xc0e4ff, 0.45);
    fill.position.set(-80, 40, -60);
    this.scene.add(fill);

    this.ground = new THREE.Mesh(
      new THREE.PlaneGeometry(1000, 1000),
      new THREE.ShadowMaterial({ opacity: 0.14 })
    );
    this.ground.rotation.x = -Math.PI / 2;
    this.ground.position.y = this.groundY;
    this.ground.receiveShadow = true;
    this.scene.add(this.ground);

    this.camera = new THREE.PerspectiveCamera(32, 1, 1, 2000);
    this.controls = new OrbitControls(this.camera, this.canvas);
    this.controls.enablePan = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.62;
    this.controls.minDistance = 35;
    this.controls.maxDistance = 520;
    this.controls.autoRotate = this.autoRotate;
    this.controls.autoRotateSpeed = 1.6;

    this.root = new THREE.Group();
    this.scene.add(this.root);

    this.resizeObs = new ResizeObserver(this._onResize);
    this.resizeObs.observe(this.canvas.parentElement);
    this._onResize();

    this._visible = true;
    if (typeof IntersectionObserver !== 'undefined') {
      this.visibleObs = new IntersectionObserver(([entry]) => {
        this._visible = entry.isIntersecting;
        if (this._visible) this.redraw();
      });
      this.visibleObs.observe(this.canvas);
    }
    this.ready = true;
    this._rebuild(true);
    this.onReady();
    this._loop();
  }

  _loop() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this._loop);
    if (!this._visible) return;
    if (!this.controls.update() && !this._dirty) return;
    this._dirty = false;
    this.renderer.render(this.scene, this.camera);
  }

  /** Pide dibujar de nuevo; quieto y sin cambios no gasta batería. */
  redraw() {
    this._dirty = true;
  }

  _onResize() {
    const parent = this.canvas.parentElement;
    if (!parent || !this.renderer) return;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.redraw();
  }

  _mat(hex, opts = {}) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: opts.roughness ?? 0.42,
      metalness: opts.metalness ?? 0.02,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    });
  }

  _clearRoot() {
    this.root.traverse((obj) => {
      if (obj.isMesh) {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose?.());
        else obj.material?.dispose?.();
      }
    });
    while (this.root.children.length) this.root.remove(this.root.children[0]);
    this.root.rotation.set(0, 0, 0);
    this.root.position.set(0, 0, 0);
  }

  setState(next) {
    const prevPiece = this.state.piece;
    this.state = { ...this.state, ...next };
    if (!this.ready) return;
    this._rebuild(prevPiece !== this.state.piece);
  }

  setAutoRotate(enabled) {
    this.autoRotate = Boolean(enabled);
    if (this.controls) this.controls.autoRotate = this.autoRotate;
  }

  setView(mode = 'iso') {
    this.viewMode = mode;
    if (!this.ready) return;
    this._fitCamera(mode);
  }

  _fitCamera(mode = this.viewMode) {
    if (!this.root || !this.camera || !this.controls) return;
    this.redraw();
    const box = new THREE.Box3().setFromObject(this.root);
    if (box.isEmpty()) return;
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);

    this.ground.position.y = box.min.y - 2.5;

    const fov = (this.camera.fov * Math.PI) / 180;
    const aspect = this.camera.aspect || 1;
    const maxDimH = size.x / Math.max(0.6, aspect);
    const maxDim = Math.max(maxDimH, size.y, size.z, 34);
    const dist = (maxDim / 2 / Math.tan(fov / 2)) * 1.48;

    if (mode === 'top') {
      this.camera.position.set(center.x, center.y + dist * 1.05, center.z + 0.01);
    } else if (mode === 'front') {
      this.camera.position.set(center.x, center.y + dist * 0.08, center.z + dist * 1.05);
    } else {
      this.camera.position.set(center.x + dist * 0.24, center.y + dist * 0.36, center.z + dist * 0.96);
    }
    this.controls.target.copy(center);
    this.controls.update();
  }

  _rebuild(refit = false) {
    const key = JSON.stringify(this.state);
    if (key === this._buildKey && !refit) return;
    this._buildKey = key;

    this.redraw();
    this._clearRoot();
    const piece = this.state.piece;
    let info = '';

    if (piece === 'lapiz') {
      info = this._buildPencil();
    } else if (piece === 'esfera') {
      info = this._buildSnowGlobe();
    } else {
      info = this._buildShadowKeychain();
    }

    this.onStats(info);
    if (refit || !this._didFirstFit) {
      this._didFirstFit = true;
      this._fitCamera(this.viewMode);
    } else {
      const box = new THREE.Box3().setFromObject(this.root);
      if (!box.isEmpty()) this.ground.position.y = box.min.y - 2.5;
    }
  }

  /* ---------------------------------------------------------------- Lápiz */
  _buildPencil() {
    const safeName = (this.state.name || 'VICUNIA')
      .toLocaleUpperCase('es')
      .replace(/[^A-Z0-9ÁÉÍÓÚÜÑ -]/gi, '')
      .slice(0, 16) || 'VICUNIA';
    const clean = safeName.replace(/[0-9]/g, '').trim() || 'VICUNIA';
    let p, lay;
    try {
      p = engine.validar({ nombre: clean, refuerzo: Boolean(this.state.tube) });
      lay = engine.layout(p);
    } catch {
      p = engine.validar({ nombre: 'VICUNIA', refuerzo: Boolean(this.state.tube) });
      lay = engine.layout(p);
    }

    const frontColor = this.state.primaryColor;
    const backColor = this.state.twoTone ? this.state.secondaryColor : this.state.primaryColor;
    const frontMat = this._mat(frontColor, { doubleSide: true });
    const backMat = this._mat(backColor);

    const group = new THREE.Group();
    lay.items.forEach((it) => {
      const geom3 = engine.letraSolida(it, p);
      const { front, back } = splitFrontBack(engine.triangulos(geom3));

      const backGeo = new THREE.BufferGeometry();
      backGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(back), 3));
      backGeo.computeVertexNormals();
      const backMesh = new THREE.Mesh(backGeo, backMat);
      backMesh.position.x = it.x - lay.length / 2;
      backMesh.castShadow = backMesh.receiveShadow = true;
      group.add(backMesh);

      const frontGeo = new THREE.BufferGeometry();
      frontGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(front), 3));
      frontGeo.computeVertexNormals();
      const frontMesh = new THREE.Mesh(frontGeo, frontMat);
      frontMesh.position.x = it.x - lay.length / 2;
      frontMesh.renderOrder = 1;
      group.add(frontMesh);
    });

    if (p.refuerzo) {
      const tube = new THREE.Mesh(jscadToBufferGeometry(engine.tuboSolido(p, lay.length), true), backMat);
      tube.position.x = -lay.length / 2;
      tube.castShadow = tube.receiveShadow = true;
      group.add(tube);
    }

    if (this.state.showPen) {
      const penGroup = new THREE.Group();
      const r = Math.max(1.2, p.agujero / 2 - 0.25);
      const len = lay.length + 46;
      const tip = Math.max(10, r * 3.5);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), this._mat(PEN_COLOR));
      const wood = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.28, r, tip, 6), this._mat('#e7c39a'));
      const lead = new THREE.Mesh(new THREE.CylinderGeometry(0.01, r * 0.28, tip * 0.28, 6), this._mat('#3a3a44'));
      wood.position.y = len / 2 + tip / 2;
      lead.position.y = len / 2 + tip + tip * 0.14;
      [body, wood, lead].forEach((m) => { m.castShadow = true; penGroup.add(m); });
      penGroup.rotation.z = -Math.PI / 2;
      penGroup.position.set(16, p.espesor / 2, 0);
      group.add(penGroup);
    }

    group.position.y = -p.espesor / 2;
    this.root.add(group);
    return `${p.nombre} · ${lay.length.toFixed(0)} mm de ancho · Pasador para lápiz`;
  }

  /* --------------------------------------------------- Llavero con sombra */
  _buildShadowKeychain() {
    const k = engine.llaveroSolido(this.state.name);
    const baseMat = this._mat(this.state.secondaryColor, { roughness: 0.45 });
    const textMat = this._mat(this.state.primaryColor, { roughness: 0.36 });

    const group = new THREE.Group();

    const baseMesh = new THREE.Mesh(jscadToBufferGeometry(k.base3d, false), baseMat);
    baseMesh.castShadow = baseMesh.receiveShadow = true;
    group.add(baseMesh);

    const textMesh = new THREE.Mesh(jscadToBufferGeometry(k.text3d, false), textMat);
    textMesh.castShadow = textMesh.receiveShadow = true;
    group.add(textMesh);

    const ringGeo = new THREE.TorusGeometry(6.2, 0.9, 16, 40);
    const ringMat = new THREE.MeshStandardMaterial({ color: '#D7DCE4', metalness: 0.85, roughness: 0.24 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.set(k.holeCenterX - 5.2, k.holeCenterY, 1.4);
    ring.rotation.x = Math.PI / 2.6;
    ring.rotation.y = 0.28;
    ring.castShadow = true;
    group.add(ring);

    group.rotation.x = -0.35;
    this.root.add(group);
    return `${k.nombre} · ${k.length.toFixed(0)} × ${k.height.toFixed(0)} mm · Contorno sombra + ojal`;
  }

  /* ------------------------------------------------ Bola de Nieve / Esfera */
  _buildSnowGlobe() {
    const clean = (this.state.name || 'VICUNIA').trim() || 'VICUNIA';
    const baseMat = this._mat(this.state.primaryColor, { roughness: 0.42 });
    const accentMat = this._mat(this.state.twoTone ? this.state.secondaryColor : this.state.primaryColor, { roughness: 0.35 });
    const group = new THREE.Group();

    // 1. Aro circular 80mm + tapita colgante con ojal (build_adornos.py)
    const ringShape = new THREE.Shape();
    ringShape.absarc(0, 0, 40, 0, Math.PI * 2, false);
    const innerHole = new THREE.Path();
    innerHole.absarc(0, 0, 37.3, 0, Math.PI * 2, true);
    ringShape.holes.push(innerHole);

    const ringMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(ringShape, { depth: 2.4, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.15, bevelSegments: 2, curveSegments: 64 }),
      baseMat
    );
    ringMesh.castShadow = ringMesh.receiveShadow = true;
    group.add(ringMesh);

    // Tapita superior y ojal
    const capShape = new THREE.Shape();
    capShape.moveTo(-8, 37.6);
    capShape.lineTo(8, 37.6);
    capShape.lineTo(8, 45.6);
    capShape.lineTo(-8, 45.6);
    capShape.closePath();
    const capMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(capShape, { depth: 2.4, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.12, bevelSegments: 2 }),
      baseMat
    );
    capMesh.castShadow = true;
    group.add(capMesh);

    const eyeShape = new THREE.Shape();
    eyeShape.absarc(0, 47.4, 4.8, 0, Math.PI * 2, false);
    const eyeHole = new THREE.Path();
    eyeHole.absarc(0, 47.4, 2.25, 0, Math.PI * 2, true);
    eyeShape.holes.push(eyeHole);
    const eyeMesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(eyeShape, { depth: 2.4, bevelEnabled: false, curveSegments: 28 }),
      baseMat
    );
    eyeMesh.castShadow = true;
    group.add(eyeMesh);

    // 2. 4 copos de nieve de 6 puntas en las diagonales (build_adornos.py)
    const flakePositions = [
      [1, 1], [-1, 1], [-1, -1], [1, -1],
    ];
    const diag = 29 / Math.SQRT2;
    flakePositions.forEach(([sx, sy]) => {
      const cx = diag * sx;
      const cy = diag * sy;
      const baseAngle = Math.atan2(sy, sx);
      for (let arm = 0; arm < 6; arm += 1) {
        const a = baseAngle + (arm * Math.PI) / 3;
        const dx = Math.cos(a);
        const dy = Math.sin(a);
        const branch = makeCapsuleRectMesh(cx, cy, cx + 8.5 * dx, cy + 8.5 * dy, 0.72, 2.4, baseMat);
        if (branch) group.add(branch);
        const bx = cx + 4.6 * dx;
        const by = cy + 4.6 * dy;
        [-1, 1].forEach((side) => {
          const t = a + side * ((38 * Math.PI) / 180);
          const twig = makeCapsuleRectMesh(bx, by, bx + 3.1 * Math.cos(t), by + 3.1 * Math.sin(t), 0.62, 2.4, baseMat);
          if (twig) group.add(twig);
        });
      }
    });

    // 3. Nombre cruzando el diámetro interno del aro
    const outlines = engine.glyphOutlines(clean, 75.4, 22);
    outlines.forEach(({ outer, holes }) => {
      const shape = shapeFromPolygon(outer, holes);
      if (!shape) return;
      const mesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(shape, { depth: 2.4, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.12, bevelSegments: 2 }),
        this.state.twoTone ? accentMat : baseMat
      );
      mesh.castShadow = mesh.receiveShadow = true;
      group.add(mesh);
    });

    // Realce frontal del borde si 2 colores está activo
    if (this.state.twoTone) {
      const rimShape = new THREE.Shape();
      rimShape.absarc(0, 0, 39.7, 0, Math.PI * 2, false);
      const rimHole = new THREE.Path();
      rimHole.absarc(0, 0, 37.6, 0, Math.PI * 2, true);
      rimShape.holes.push(rimHole);
      const rimMesh = new THREE.Mesh(
        new THREE.ExtrudeGeometry(rimShape, { depth: 0.5, bevelEnabled: false, curveSegments: 64 }),
        accentMat
      );
      rimMesh.position.z = 2.45;
      group.add(rimMesh);
    }

    // Cordón colgante discreto
    const cord = new THREE.Mesh(
      new THREE.TorusGeometry(6.5, 0.45, 10, 32, Math.PI * 1.4),
      this._mat('#C9BDFA', { roughness: 0.7 })
    );
    cord.position.set(0, 53.5, 1.2);
    cord.rotation.z = -Math.PI * 0.2;
    group.add(cord);

    group.position.set(0, -4, -1.2);
    group.rotation.x = -0.14;
    this.root.add(group);
    return `${clean.slice(0, 16)} · Diámetro 80 mm · 4 copos de nieve + ojal superior`;
  }

  async snapshot(background = '#F3F0FF') {
    if (!this.renderer) return null;
    const prevColor = new THREE.Color();
    this.renderer.getClearColor(prevColor);
    const prevAlpha = this.renderer.getClearAlpha();
    this.renderer.setClearColor(background, 1);
    this.renderer.render(this.scene, this.camera);
    const blob = await new Promise((resolve) => this.canvas.toBlob(resolve, 'image/png'));
    this.renderer.setClearColor(prevColor, prevAlpha);
    return blob;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    this.resizeObs?.disconnect?.();
    this._clearRoot();
    this.controls?.dispose?.();
    this.envTex?.dispose?.();
    this.renderer?.dispose?.();
  }
}
