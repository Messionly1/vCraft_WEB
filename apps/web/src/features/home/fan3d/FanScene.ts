// Cảnh three.js của quạt xếp nếp (ADR-16). Lớp này giữ toàn bộ WebGL; React chỉ gọi các setter.
import {
  NeutralToneMapping,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  DynamicDrawUsage,
  FrontSide,
  Group,
  HemisphereLight,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PointLight,
  Raycaster,
  SRGBColorSpace,
  Scene,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
  type Texture,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  PANELS,
  foldAngle,
  leafVertexCount,
  ribFolds,
  writeLeafPositions,
  writeLeafUvs,
} from './geometry';
import { BUILT, type CameraPose, type FanBuild, type LayerId } from './layers';
import { DEFAULT_DESIGN, paperOf, tasselOf, type FanDesign } from './design';
import { Flock } from './birds';
import { Motifs } from './motifs';
import { SWALLOW_SPOTS, TEX_H, TEX_W, drawArt, drawBack, drawPaper, makeCanvas } from './textures';

/** Sky light strength; it stands in for the room environment map (see constructor). */
const HEMI = 1.9;
const FILL = 1;

export interface FanSceneEvents {
  onHover: (layer: LayerId | null) => void;
  onSelect: (layer: LayerId) => void;
  /** The visitor grabbed the fan: the UI turns its auto-rotate toggle off. */
  onGrab: () => void;
}

const HIGHLIGHT = new Color('#7A1E14');
/** Unchanged frames in a row before the render loop sleeps (lets damping and fades finish). */
const STILL_FRAMES = 3;
const idleApi = window as Partial<Pick<Window, 'requestIdleCallback' | 'cancelIdleCallback'>>;
const whenIdle = (fn: (deadline?: IdleDeadline) => void): number =>
  idleApi.requestIdleCallback
    ? idleApi.requestIdleCallback(fn, { timeout: 3000 })
    : window.setTimeout(fn, 500);
const cancelIdle = (id: number) =>
  idleApi.cancelIdleCallback ? idleApi.cancelIdleCallback(id) : window.clearTimeout(id);
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

interface Tween {
  from: number;
  to: number;
  start: number;
  ms: number;
  apply: (value: number) => void;
}

export class FanScene {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(28, 1, 0.05, 50);
  private controls: OrbitControls;
  private key = new DirectionalLight('#fff4e2', 2.4);
  private hemi = new HemisphereLight('#fff6e8', '#8a6a48', HEMI);
  private fill = new DirectionalLight('#fff3e0', FILL);
  private back = new PointLight('#ffcf86', 0, 6, 1.4);
  /** Soft light from behind so the back face is not left in the dark. */
  private rim = new DirectionalLight('#fff1dc', 0.9);

  private layers: Record<LayerId, Group> = {
    ribs: new Group(),
    leaf: new Group(),
    art: new Group(),
    rivet: new Group(),
  };
  private leafGeometry = new BufferGeometry();
  private ribs: { mesh: Mesh; fold: number }[] = [];
  private paper: MeshStandardMaterial;
  private materials: Partial<Record<LayerId, MeshStandardMaterial[]>> = {};

  private spread = 150;
  private explode = 0;
  private hovered: LayerId | null = null;
  private selected: LayerId | null = null;
  private tweens = new Map<string, Tween>();
  private fan = new Group();
  private paperCanvas = makeCanvas();
  private artCanvas = makeCanvas();
  private ink: HTMLCanvasElement | null = null;
  private backCanvas = makeCanvas();
  private paperTex!: CanvasTexture;
  private artTex!: CanvasTexture;
  private maskCanvas = makeCanvas();
  private maskTex!: CanvasTexture;
  /** Half-size copies the painting is drawn into while the ink runs in: a quarter of the work. */
  private artDraft = makeCanvas(TEX_W / 2, TEX_H / 2);
  private maskDraft = makeCanvas(TEX_W / 2, TEX_H / 2);
  private artDraftTex!: CanvasTexture;
  private maskDraftTex!: CanvasTexture;
  private artMat!: MeshStandardMaterial;
  private artProgress = 1;
  private build: FanBuild = { ...BUILT };
  /** Painted elements that are away from the leaf right now ('swallows', leaf and stroke ids). */
  private hidden = new Set<string>();
  /** The fan is closed and the painting's living parts are in the air. */
  private out = false;
  private birdsArmed = false;
  private flock = new Flock(SWALLOW_SPOTS.length);
  private motifs!: Motifs;
  private idle = 0;
  /** Flying pieces while they are on the leaf (peeling off, touching down), drawn on its folds. */
  private overlayCanvas = document.createElement('canvas');
  private overlayTex!: CanvasTexture;
  private overlayKey = '';
  private lastFrame = 0;
  private backTex!: CanvasTexture;
  private tasselMat!: MeshStandardMaterial;
  private design: FanDesign = DEFAULT_DESIGN;
  private camFrom = { p: new Vector3(), t: new Vector3() };
  private camTo = { p: new Vector3(), t: new Vector3() };
  private frame = 0;
  /** On screen: frames may be drawn. */
  private running = false;
  /** On screen but nothing moves: the loop stopped until wake() (no GPU work on a still fan). */
  private sleeping = false;
  /** Frames in a row where nothing moved. */
  private stillFrames = 0;
  /** Shaders built (compileAsync done): only then may a frame be drawn without stalling. */
  private compiled = false;
  private disposed = false;
  private resize: ResizeObserver;
  private raycaster = new Raycaster();
  private pointer = new Vector2();
  private disposers: (() => void)[] = [];
  private floorShadow = new Mesh(
    new PlaneGeometry(2.4, 0.8),
    new MeshBasicMaterial({ map: fanShadow(), transparent: true, depthWrite: false }),
  );

  constructor(
    private canvas: HTMLCanvasElement,
    private events: FanSceneEvents,
    private reduced: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    // Checking shader errors makes three.js wait for the GPU driver on the first frame
    // (getProgramParameter LINK_STATUS): over a second on integrated GPUs. Keep it for dev only.
    this.renderer.debug.checkShaderErrors = import.meta.env.DEV;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;

    // No PMREM room environment: building it and the bigger env-mapped shaders cost ~2 s of
    // frozen main thread on integrated GPUs (measured, Intel UHD / D3D11). A warm sky light and a
    // soft front fill give the paper the same open, even light.
    this.fill.position.set(0.4, 1.1, 3);

    this.setLight(-35);
    this.back.position.set(0, 0.55, -0.9);
    this.rim.position.set(-1.5, 2, -3);
    this.scene.add(this.key, this.hemi, this.fill, this.back, this.rim);

    // A painted soft shadow instead of a real shadow map: the shadow pass doubled the shader
    // compile freeze on first paint (~1.2 s on Intel UHD) for a 9 %-opacity smudge on the floor.
    this.floorShadow.rotation.x = -Math.PI / 2;
    this.floorShadow.position.set(0, -0.34, -0.7);
    this.floorShadow.renderOrder = -1;
    this.scene.add(this.floorShadow);

    drawPaper(this.paperCanvas, paperOf(this.design.paper));
    drawArt(this.artCanvas, this.maskCanvas, this.design, 1);
    drawBack(this.backCanvas, this.design);
    const texture = (canvas: HTMLCanvasElement) => {
      const t = new CanvasTexture(canvas);
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
      return t;
    };

    // Leaf: one dynamic triangle soup shared by the paper and the two paintings.
    const positions = new BufferAttribute(new Float32Array(leafVertexCount() * 3), 3);
    positions.setUsage(DynamicDrawUsage);
    this.leafGeometry.setAttribute('position', positions);
    this.leafGeometry.setAttribute(
      'uv',
      new BufferAttribute(writeLeafUvs(new Float32Array(leafVertexCount() * 2)), 2),
    );
    this.paper = new MeshStandardMaterial({
      map: (this.paperTex = texture(this.paperCanvas)),
      side: DoubleSide,
      roughness: 0.9,
      metalness: 0,
    });
    const paperMesh = new Mesh(this.leafGeometry, this.paper);
    const overlay = (map: CanvasTexture, side: typeof FrontSide | typeof BackSide) =>
      new MeshStandardMaterial({
        map,
        side,
        transparent: true,
        depthWrite: false,
        roughness: 0.82,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
    const artMat = (this.artMat = overlay((this.artTex = texture(this.artCanvas)), FrontSide));
    this.artDraftTex = texture(this.artDraft);
    // Gold leaf: the mask's blue channel makes it metal, green sets how rough it is.
    this.maskTex = new CanvasTexture(this.maskCanvas);
    this.maskDraftTex = new CanvasTexture(this.maskDraft);
    artMat.metalnessMap = this.maskTex;
    artMat.roughnessMap = this.maskTex;
    artMat.metalness = 1;
    artMat.roughness = 1;
    const backMat = overlay((this.backTex = texture(this.backCanvas)), BackSide);
    this.layers.leaf.add(paperMesh, new Mesh(this.leafGeometry, backMat));
    const artMesh = new Mesh(this.leafGeometry, artMat);
    this.overlayCanvas.width = TEX_W / 2;
    this.overlayCanvas.height = TEX_H / 2;
    const overlayMat = overlay((this.overlayTex = texture(this.overlayCanvas)), FrontSide);
    overlayMat.polygonOffsetFactor = overlayMat.polygonOffsetUnits = -3;
    this.layers.art.add(artMesh, new Mesh(this.leafGeometry, overlayMat));
    this.scene.add(this.flock.root);
    this.buildMotifs();

    // Ribs behind every valley fold; the outer two are lacquered guard sticks in front.
    const bamboo = new MeshStandardMaterial({ color: '#C99A5C', roughness: 0.5, metalness: 0 });
    const lacquer = new MeshStandardMaterial({ color: '#4E2C14', roughness: 0.32, metalness: 0 });
    for (const fold of ribFolds()) {
      const guard = fold === 0 || fold === PANELS;
      const length = guard ? 1.06 : 0.985;
      const geometry = new BoxGeometry(guard ? 0.05 : 0.018, length, guard ? 0.014 : 0.006);
      geometry.translate(0, length / 2, 0);
      const mesh = new Mesh(geometry, guard ? lacquer : bamboo);
      mesh.position.z = guard
        ? 0.012 * (fold === 0 ? 1 : -1) + (fold === 0 ? 0.02 : -0.01)
        : -0.006;
      this.layers.ribs.add(mesh);
      this.ribs.push({ mesh, fold });
    }

    // Rivet with a washer and a red tassel.
    const brass = new MeshStandardMaterial({ color: '#C9A05A', metalness: 0.92, roughness: 0.28 });
    const pin = new Mesh(new CylinderGeometry(0.028, 0.028, 0.085, 32), brass);
    pin.rotation.x = Math.PI / 2;
    const washer = new Mesh(new TorusGeometry(0.03, 0.009, 12, 32), brass);
    washer.position.z = 0.044;
    const silk = (this.tasselMat = new MeshStandardMaterial({ color: '#B3261E', roughness: 0.75 }));
    const cord = new Mesh(
      new TubeGeometry(
        new CatmullRomCurve3([
          new Vector3(0, -0.02, 0.03),
          new Vector3(0.02, -0.12, 0.05),
          new Vector3(0.035, -0.2, 0.04),
        ]),
        24,
        0.006,
        8,
      ),
      silk,
    );
    const tassel = new Mesh(new ConeGeometry(0.03, 0.12, 20, 1, true), silk);
    tassel.position.set(0.035, -0.25, 0.04);
    this.layers.rivet.add(pin, washer, cord, tassel);

    this.materials = {
      ribs: [bamboo, lacquer],
      leaf: [this.paper, backMat],
      art: [artMat],
      rivet: [brass, silk],
    };
    const fan = this.fan;
    for (const [id, group] of Object.entries(this.layers)) {
      group.traverse((o) => (o.userData.layer = id));
      fan.add(group);
    }
    this.scene.add(fan);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.enableZoom = false;
    this.controls.enablePan = false;
    this.controls.autoRotateSpeed = 2.2;
    this.controls.minPolarAngle = 0.35;
    this.controls.maxPolarAngle = 1.85;
    this.controls.addEventListener('start', () => {
      this.wake();
      this.tweens.delete('camera');
      if (this.controls.autoRotate) this.events.onGrab();
      this.controls.autoRotate = false;
    });

    this.applySpread();
    this.resize = new ResizeObserver(() => this.fit());
    this.resize.observe(canvas.parentElement ?? canvas);
    this.fit();

    const move = (event: PointerEvent) => this.pick(event, false);
    const leave = () => this.setHovered(null);
    const click = (event: PointerEvent) => this.pick(event, true);
    canvas.addEventListener('pointermove', move);
    canvas.addEventListener('pointerleave', leave);
    canvas.addEventListener('click', click as EventListener);
    // Build every shader now, in the background, so the first frame and the first time the
    // swallows fly out do not stall while the GPU driver compiles.
    // Nothing is drawn until then: a render() before the programs are ready makes three.js
    // compile them synchronously, which froze the home page for a moment right after load.
    this.renderer
      .compileAsync(this.scene, this.camera)
      .catch(() => undefined)
      .then(() => {
        if (this.disposed) return;
        this.compiled = true;
        this.render();
        // Marks the first real frame (used by the performance check).
        canvas.dataset.ready = '1';
      });
    this.disposers.push(() => {
      for (const t of [this.artTex, this.maskTex, this.artDraftTex, this.maskDraftTex]) t.dispose();
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerleave', leave);
      canvas.removeEventListener('click', click as EventListener);
    });
  }

  private fit() {
    const parent = this.canvas.parentElement ?? this.canvas;
    const { clientWidth: w, clientHeight: h } = parent;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.render();
  }

  private applySpread() {
    const position = this.leafGeometry.getAttribute('position') as BufferAttribute;
    writeLeafPositions(this.spread, position.array as Float32Array);
    position.needsUpdate = true;
    this.leafGeometry.computeVertexNormals();
    this.leafGeometry.computeBoundingSphere();
    for (const { mesh, fold } of this.ribs) {
      mesh.rotation.z = -MathUtils.degToRad(foldAngle(fold, this.spread));
    }
    this.checkBirds();
  }

  /** Where painted swallow i sits on the leaf right now, in world space. */
  private homeOf = (i: number, out: Vector3) => {
    const [r, deg] = SWALLOW_SPOTS[i] ?? [0.85, 0];
    return this.spotAt(r, deg, out);
  };

  /** Where polar spot (r, deg) of the painting sits on the folded leaf, in world space. */
  private spotAt = (r: number, deg: number, out: Vector3) => {
    const fold = ((deg + 89) / 178) * PANELS;
    const a = MathUtils.degToRad(foldAngle(fold, this.spread));
    out.set(r * Math.sin(a), r * Math.cos(a), 0.015);
    this.layers.art.updateWorldMatrix(true, false);
    return this.layers.art.localToWorld(out);
  };

  /** The leaves, blossoms or brush strokes of the current design, all on the painting. */
  private buildMotifs() {
    this.motifs?.dispose();
    const motifs = (this.motifs = new Motifs(this.design));
    this.scene.add(motifs.root);
    this.flock.reset();
    this.hidden.clear();
    this.out = false;
    // Cutting the painting up takes a moment: do it bit by bit in idle time, before the
    // visitor closes the fan, and never while the ink is running in (that needs every frame).
    cancelIdle(this.idle);
    // With reduced motion nothing ever flies, so there is nothing to cut or upload.
    if (this.reduced) return;
    let uploads: Texture[] | undefined;
    const step = (deadline?: IdleDeadline) => {
      const until = performance.now() + Math.max(3, Math.min(deadline?.timeRemaining() ?? 8, 10));
      if (!this.tweens.has('reveal') && motifs.prepareSome(until)) {
        if (!uploads) {
          // A fan already closed while the cutting ran can let its painting fly now.
          this.checkBirds();
          uploads = [];
          motifs.root.traverse((o) => {
            if (o instanceof Mesh && o.material instanceof MeshStandardMaterial && o.material.map)
              uploads!.push(o.material.map);
          });
          this.renderer.compileAsync(motifs.root, this.camera, this.scene).catch(() => undefined);
        }
        // Send the cut pieces to the GPU now, not in the frame the fan closes.
        while (uploads.length && performance.now() < until)
          this.renderer.initTexture(uploads.pop()!);
        if (!uploads.length) return;
      }
      this.idle = whenIdle(step);
    };
    this.idle = whenIdle(step);
  }

  /** Closing the fan lets the swallows and the painting's living parts fly out; opening calls them back. */
  private checkBirds() {
    if (!this.birdsArmed || this.reduced) return;
    if (this.spread < 75 && !this.out) {
      // Cut a slice per frame rather than the whole painting at once (e.g. a design changed
      // while the fan is closed); the idle cutting above calls back here once it is done.
      if (!this.motifs.prepareSome(performance.now() + 4)) return;
      this.out = true;
      // Swallows still on their way home from the last time finish landing first.
      const birds = this.flock.home;
      this.hidden = new Set([...(birds ? ['swallows'] : []), ...this.motifs.ids]);
      this.paintArt(this.artProgress);
      if (birds) this.flock.release(this.homeOf);
      this.motifs.release(this.spotAt);
    } else if (this.spread > 115 && this.out) {
      this.out = false;
      this.flock.recall();
      this.motifs.recall();
    }
    // Swallows or cut-outs may have taken off (also from the idle cutting): keep drawing.
    this.wake();
  }

  /** Let the swallows react to the spread from now on (after the opening animation). */
  armBirds() {
    this.birdsArmed = true;
  }

  private applyExplode() {
    const e = this.explode;
    this.layers.ribs.position.z = -0.42 * e;
    this.layers.art.position.z = 0.3 * e;
    this.layers.rivet.position.z = 0.6 * e;
  }

  private paintHighlight() {
    const focus = this.hovered ?? this.selected;
    for (const [id, list] of Object.entries(this.materials)) {
      for (const material of list ?? []) {
        const on = id === focus;
        material.emissive.copy(on ? HIGHLIGHT : new Color(0));
        material.emissiveIntensity = on ? 0.35 : 0;
      }
    }
    this.paperGlow();
  }

  private backlit = false;

  private paperGlow() {
    if (!this.backlit) return;
    this.paper.emissive.set('#ffcf94');
    this.paper.emissiveIntensity = 0.8;
  }

  private setHovered(layer: LayerId | null) {
    if (layer === this.hovered) return;
    this.hovered = layer;
    this.canvas.style.cursor = layer ? 'pointer' : 'grab';
    this.events.onHover(layer);
    this.paintHighlight();
    this.render();
  }

  private pick(event: PointerEvent, select: boolean) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObjects(Object.values(this.layers), true)[0];
    const layer = (hit?.object.userData.layer as LayerId | undefined) ?? null;
    if (select && layer) this.events.onSelect(layer);
    else if (!select && event.pointerType === 'mouse') this.setHovered(layer);
  }

  private tween(
    name: string,
    from: number,
    to: number,
    ms: number,
    apply: (v: number) => void,
    delay = 0,
  ) {
    if (this.reduced || ms === 0) {
      apply(to);
      this.render();
      return;
    }
    this.tweens.set(name, { from, to, start: performance.now() + delay, ms, apply });
    this.wake();
  }

  // ——— Public setters used by the React wrapper ———

  setSpread(spread: number, animate = false) {
    this.tween('spread', this.spread, spread, animate ? 1600 : 0, (v) => {
      this.spread = v;
      this.applySpread();
    });
  }

  setExplode(explode: number, animate = true) {
    this.tween('explode', this.explode, explode, animate ? 600 : 0, (v) => {
      this.explode = v;
      this.applyExplode();
    });
  }

  /**
   * Build the fan layer by layer (QR trace page): ribs grow out of the rivet one after another,
   * the rivet and tassel pop in, the paper spreads out from the rivet, then the ink runs in.
   */
  setBuild(target: FanBuild, animate = true) {
    const from = { ...this.build };
    this.tween('build', 0, 1, animate ? 1100 : 0, (v) => {
      for (const key of Object.keys(target) as (keyof FanBuild)[]) {
        this.build[key] = from[key] + (target[key] - from[key]) * v;
      }
      this.applyBuild();
    });
  }

  private applyBuild() {
    const { ribs, rivet, leaf, art } = this.build;
    const last = Math.max(1, this.ribs.length - 1);
    this.ribs.forEach(({ mesh }, i) => {
      // The first rib starts at once, the last one at 60 %; each takes 40 % of the stage to grow.
      const grown = MathUtils.clamp((ribs - (i / last) * 0.6) / 0.4, 0, 1);
      mesh.visible = grown > 0;
      mesh.scale.y = Math.max(grown, 0.001);
    });
    const r = rivet > 0 ? Math.max(0.001, 1 - (1 - rivet) ** 3) : 0.001;
    this.layers.rivet.visible = rivet > 0;
    this.layers.rivet.scale.setScalar(r);
    const l = Math.max(0.001, 1 - (1 - leaf) ** 2);
    this.layers.leaf.visible = leaf > 0;
    this.layers.art.visible = leaf > 0 && art > 0;
    this.layers.leaf.scale.set(l, l, 1);
    this.layers.art.scale.set(l, l, 1);
    if (Math.abs(art - this.artProgress) > 0.004 || (art === 1 && this.artProgress !== 1)) {
      this.paintArt(art);
    } else {
      this.render();
    }
  }

  /** Azimuth of the key light in degrees, -90 (left) … 90 (right). */
  setLight(deg: number) {
    const a = MathUtils.degToRad(deg);
    this.key.position.set(3 * Math.sin(a), 3.2, 3 * Math.cos(a));
    this.floorShadow.position.x = -0.3 * Math.sin(a);
    this.render();
  }

  setBacklit(on: boolean) {
    this.backlit = on;
    this.back.intensity = on ? 14 : 0;
    this.key.intensity = on ? 0.45 : 2.4;
    this.hemi.intensity = on ? 0.3 : HEMI;
    this.fill.intensity = on ? 0 : FILL;
    // Light through the paper: it glows warm with its own fibres (emissive map), stays a little
    // see-through so the ribs behind it read as dark lines, and the floor shadow goes (the lamp
    // is behind the fan, the stage around it is dark).
    this.paper.transparent = on;
    this.paper.opacity = on ? 0.82 : 1;
    this.paper.emissiveMap = on ? this.paperTex : null;
    this.paper.needsUpdate = true;
    this.floorShadow.visible = !on;
    this.paintHighlight();
    this.render();
  }

  /** Off: the fan cannot be dragged and touches scroll the page through it. */
  setInteractive(on: boolean) {
    this.controls.enabled = on;
    this.canvas.style.touchAction = on ? 'none' : 'pan-y';
    this.canvas.style.cursor = on ? 'grab' : 'default';
  }

  setAutoRotate(on: boolean) {
    this.controls.autoRotate = on && !this.reduced;
    this.wake();
  }

  setSelected(layer: LayerId | null) {
    this.selected = layer;
    this.paintHighlight();
    this.render();
  }

  goTo(pose: CameraPose, animate = true) {
    this.camFrom.p.copy(this.camera.position);
    this.camFrom.t.copy(this.controls.target);
    this.camTo.p.set(...pose.position);
    this.camTo.t.set(...pose.target);
    this.tween('camera', 0, 1, animate ? 1100 : 0, (v) => {
      this.camera.position.lerpVectors(this.camFrom.p, this.camTo.p, v);
      this.controls.target.lerpVectors(this.camFrom.t, this.camTo.t, v);
    });
  }

  /** Repaint the leaf for a new design; `reveal` lets the ink run in again. */
  setDesign(design: FanDesign, reveal = false) {
    const paperChanged = design.paper !== this.design.paper;
    const cutsChanged =
      paperChanged || design.pattern !== this.design.pattern || design.text !== this.design.text;
    this.design = design;
    if (cutsChanged) {
      // New things to cut out: everything lands back on the painting at once.
      this.buildMotifs();
      this.checkBirds();
    }
    const paper = paperOf(design.paper);
    if (paperChanged) {
      drawPaper(this.paperCanvas, paper);
      this.paperTex.needsUpdate = true;
      this.paper.roughness = paper.silk ? 0.5 : 0.9;
    }
    drawBack(this.backCanvas, design);
    this.backTex.needsUpdate = true;
    this.tasselMat.color.set(tasselOf(design.tassel).color);
    if (reveal) this.reveal(1600);
    else this.paintArt(1);
  }

  /** The visitor's own brush strokes (InkPad), laid over the painting; null removes them. */
  setInk(ink: HTMLCanvasElement | null) {
    this.ink = ink;
    this.paintArt(this.artProgress);
  }

  /** Draw the painting stroke by stroke over `ms`, after `delay`. */
  reveal(ms = 2600, delay = 0) {
    if (this.reduced) {
      this.paintArt(1);
      return;
    }
    this.paintArt(0);
    this.tween('reveal', 0, 1, ms, (v) => this.paintArt(v), delay);
  }

  private paintArt(progress: number, hide: ReadonlySet<string> = this.hidden) {
    this.artProgress = progress;
    // While the ink runs in the painting changes every frame: draw the half-size draft.
    const draft = progress < 1;
    const art = draft ? this.artDraftTex : this.artTex;
    const mask = draft ? this.maskDraftTex : this.maskTex;
    drawArt(
      art.image as HTMLCanvasElement,
      mask.image as HTMLCanvasElement,
      this.design,
      progress,
      hide,
    );
    const image = art.image as HTMLCanvasElement;
    if (this.ink) image.getContext('2d')?.drawImage(this.ink, 0, 0, image.width, image.height);
    art.needsUpdate = true;
    mask.needsUpdate = true;
    this.artMat.map = art;
    this.artMat.metalnessMap = mask;
    this.artMat.roughnessMap = mask;
    // The render loop draws the next frame anyway (woken if it was asleep on a still fan).
    if (!this.running) this.render();
    else this.wake();
  }

  /** Tilt from the phone's gyroscope, in degrees: beta front/back, gamma left/right. */
  setTilt(beta: number | null, gamma: number | null) {
    if (beta === null || gamma === null) {
      this.fan.rotation.set(0, 0, 0);
      this.wake();
      return;
    }
    this.fan.rotation.x = MathUtils.degToRad(MathUtils.clamp(beta - 45, -35, 35));
    this.fan.rotation.y = MathUtils.degToRad(MathUtils.clamp(gamma, -45, 45) * 1.4);
    this.wake();
  }

  /** Front view of the finished fan as a JPEG data URL, for the quote request. */
  snapshot(): string {
    // The picture is wanted now: compile synchronously if the background build is not done.
    this.compiled = true;
    this.tweens.delete('reveal');
    this.paintArt(1, new Set());
    this.flock.setVisible(false);
    this.motifs.setVisible(false);
    // Moving the leaf for the picture must not send the swallows anywhere.
    const armed = this.birdsArmed;
    this.birdsArmed = false;
    const saved = {
      position: this.camera.position.clone(),
      target: this.controls.target.clone(),
      rotation: this.fan.rotation.clone(),
      explode: this.explode,
      spread: this.spread,
    };
    this.camera.position.set(0, 0.62, 3.1);
    this.controls.target.set(0, 0.4, 0);
    this.camera.lookAt(this.controls.target);
    this.fan.rotation.set(0, 0, 0);
    this.explode = 0;
    this.applyExplode();
    this.spread = 150;
    this.applySpread();
    this.renderer.setClearColor('#FBF7EE', 1);
    this.render();
    const url = this.renderer.domElement.toDataURL('image/jpeg', 0.9);
    this.renderer.setClearColor('#000000', 0);
    this.camera.position.copy(saved.position);
    this.controls.target.copy(saved.target);
    this.camera.lookAt(this.controls.target);
    this.fan.rotation.copy(saved.rotation);
    this.explode = saved.explode;
    this.applyExplode();
    this.spread = saved.spread;
    this.applySpread();
    this.flock.setVisible(true);
    this.motifs.setVisible(true);
    this.birdsArmed = armed;
    this.paintArt(1);
    return url;
  }

  /** Run the render loop only while the fan is on screen. */
  setRunning(on: boolean) {
    if (on === this.running) return;
    this.running = on;
    this.sleeping = false;
    this.stillFrames = 0;
    this.lastFrame = 0;
    if (on) this.frame = requestAnimationFrame(this.loop);
    else cancelAnimationFrame(this.frame);
  }

  /** Something may move again (a tween, a drag, a tilt, new art): restart a sleeping loop. */
  private wake() {
    this.stillFrames = 0;
    if (!this.running || !this.sleeping || this.disposed) return;
    this.sleeping = false;
    this.lastFrame = 0;
    this.frame = requestAnimationFrame(this.loop);
  }

  private loop = (now: number) => {
    const dt = this.lastFrame ? Math.min(0.05, (now - this.lastFrame) / 1000) : 0;
    this.lastFrame = now;
    const birdsHome = this.flock.update(dt, this.homeOf);
    const cardsHome = this.motifs.update(dt, this.spotAt, this.camera.position);
    if (birdsHome || cardsHome) {
      if (birdsHome) this.hidden.delete('swallows');
      if (cardsHome) for (const id of this.motifs.ids) this.hidden.delete(id);
      this.paintArt(this.artProgress);
      if (cardsHome) this.motifs.settle();
    }
    const key = this.motifs.overlayKey();
    if (key !== this.overlayKey) {
      this.overlayKey = key;
      const ctx = this.overlayCanvas.getContext('2d')!;
      ctx.clearRect(0, 0, this.overlayCanvas.width, this.overlayCanvas.height);
      this.motifs.drawOverlay(ctx, 0.5);
      this.overlayTex.needsUpdate = true;
    }
    for (const [name, t] of this.tweens) {
      if (now < t.start) continue;
      const k = Math.min(1, (now - t.start) / t.ms);
      t.apply(t.from + (t.to - t.from) * ease(k));
      if (k >= 1) this.tweens.delete(name);
    }
    const moved = this.controls.update();
    this.render();
    if (!this.running) return;
    // A still fan needs no new frames: drawing it 60 times a second kept the trace page (SCR-06)
    // and the home page busy for nothing. Sleep once a few frames in a row changed nothing
    // (damping has settled, no tween, no swallow or cut-out in the air, dust faded).
    const still =
      !moved &&
      !this.controls.autoRotate &&
      this.tweens.size === 0 &&
      this.flock.still &&
      this.motifs.home;
    this.stillFrames = still ? this.stillFrames + 1 : 0;
    if (this.stillFrames >= STILL_FRAMES) {
      this.sleeping = true;
      return;
    }
    this.frame = requestAnimationFrame(this.loop);
  };

  private render() {
    if (!this.compiled) return;
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.disposed = true;
    this.setRunning(false);
    cancelIdle(this.idle);
    this.motifs.dispose();
    this.resize.disconnect();
    this.controls.dispose();
    for (const d of this.disposers) d();
    this.scene.traverse((o: Object3D) => {
      if (o instanceof Mesh) {
        o.geometry.dispose();
        const list: Material[] = Array.isArray(o.material) ? o.material : [o.material];
        for (const m of list) {
          for (const value of Object.values(m)) {
            if (value instanceof CanvasTexture) value.dispose();
          }
          m.dispose();
        }
      }
    });
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}

/** The open fan's shadow on the floor, painted once and blurred: a half-disc spreading back
 * from the pivot (canvas bottom = toward the camera). */
function fanShadow() {
  const c = makeCanvas(512, 256);
  const g = c.getContext('2d')!;
  g.filter = 'blur(6px)';
  g.fillStyle = 'rgba(70,52,36,0.14)';
  g.beginPath();
  g.ellipse(256, 236, 230, 200, 0, Math.PI, 2 * Math.PI);
  g.ellipse(256, 236, 80, 70, 0, 2 * Math.PI, Math.PI, true);
  g.fill();
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}
