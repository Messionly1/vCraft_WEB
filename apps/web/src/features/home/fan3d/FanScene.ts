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
  MeshStandardMaterial,
  PCFSoftShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Raycaster,
  SRGBColorSpace,
  Scene,
  ShadowMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
  type Object3D,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  PANELS,
  foldAngle,
  leafVertexCount,
  ribFolds,
  writeLeafPositions,
  writeLeafUvs,
} from './geometry';
import type { CameraPose, LayerId } from './layers';
import { paintArt, paintBack, paintPaper } from './textures';

export interface FanSceneEvents {
  onHover: (layer: LayerId | null) => void;
  onSelect: (layer: LayerId) => void;
  /** The visitor grabbed the fan: the UI turns its auto-rotate toggle off. */
  onGrab: () => void;
}

const HIGHLIGHT = new Color('#7A1E14');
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
  private hemi = new HemisphereLight('#fff6e8', '#7a5a3a', 0.55);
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
  private camFrom = { p: new Vector3(), t: new Vector3() };
  private camTo = { p: new Vector3(), t: new Vector3() };
  private frame = 0;
  private running = false;
  private resize: ResizeObserver;
  private raycaster = new Raycaster();
  private pointer = new Vector2();
  private disposers: (() => void)[] = [];

  constructor(
    private canvas: HTMLCanvasElement,
    private events: FanSceneEvents,
    private reduced: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFSoftShadowMap;

    const pmrem = new PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.55;
    pmrem.dispose();

    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.radius = 4;
    this.key.shadow.bias = -0.0004;
    this.key.shadow.normalBias = 0.015;
    Object.assign(this.key.shadow.camera, { left: -1.4, right: 1.4, top: 1.6, bottom: -0.6 });
    this.setLight(-35);
    this.back.position.set(0, 0.55, -0.9);
    this.rim.position.set(-1.5, 2, -3);
    this.scene.add(this.key, this.hemi, this.back, this.rim);

    const floor = new Mesh(new PlaneGeometry(8, 8), new ShadowMaterial({ opacity: 0.09 }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.34;
    floor.receiveShadow = true;
    this.scene.add(floor);

    const texture = (paint: () => HTMLCanvasElement) => {
      const t = new CanvasTexture(paint());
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
      map: texture(paintPaper),
      side: DoubleSide,
      roughness: 0.9,
      metalness: 0,
    });
    const paperMesh = new Mesh(this.leafGeometry, this.paper);
    paperMesh.castShadow = true;
    paperMesh.receiveShadow = true;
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
    const artMat = overlay(texture(paintArt), FrontSide);
    const backMat = overlay(texture(paintBack), BackSide);
    this.layers.leaf.add(paperMesh, new Mesh(this.leafGeometry, backMat));
    const artMesh = new Mesh(this.leafGeometry, artMat);
    artMesh.receiveShadow = true;
    this.layers.art.add(artMesh);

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
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.layers.ribs.add(mesh);
      this.ribs.push({ mesh, fold });
    }

    // Rivet with a washer and a red tassel.
    const brass = new MeshStandardMaterial({ color: '#C9A05A', metalness: 0.92, roughness: 0.28 });
    const pin = new Mesh(new CylinderGeometry(0.028, 0.028, 0.085, 32), brass);
    pin.rotation.x = Math.PI / 2;
    const washer = new Mesh(new TorusGeometry(0.03, 0.009, 12, 32), brass);
    washer.position.z = 0.044;
    const silk = new MeshStandardMaterial({ color: '#B3261E', roughness: 0.75 });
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
    for (const m of [pin, washer, cord, tassel]) m.castShadow = true;
    this.layers.rivet.add(pin, washer, cord, tassel);

    this.materials = {
      ribs: [bamboo, lacquer],
      leaf: [this.paper, backMat],
      art: [artMat],
      rivet: [brass, silk],
    };
    const fan = new Group();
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
    this.disposers.push(() => {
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
    this.paper.emissive.set('#ffc979');
    this.paper.emissiveIntensity = 0.55;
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

  private tween(name: string, from: number, to: number, ms: number, apply: (v: number) => void) {
    if (this.reduced || ms === 0) {
      apply(to);
      this.render();
      return;
    }
    this.tweens.set(name, { from, to, start: performance.now(), ms, apply });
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

  /** Azimuth of the key light in degrees, -90 (left) … 90 (right). */
  setLight(deg: number) {
    const a = MathUtils.degToRad(deg);
    this.key.position.set(3 * Math.sin(a), 3.2, 3 * Math.cos(a));
    this.render();
  }

  setBacklit(on: boolean) {
    this.backlit = on;
    this.back.intensity = on ? 14 : 0;
    this.key.intensity = on ? 0.45 : 2.4;
    this.hemi.intensity = on ? 0.3 : 0.55;
    this.paper.transparent = on;
    this.paper.opacity = on ? 0.8 : 1;
    this.paper.needsUpdate = true;
    this.paintHighlight();
    this.render();
  }

  setAutoRotate(on: boolean) {
    this.controls.autoRotate = on && !this.reduced;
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

  /** Run the render loop only while the fan is on screen. */
  setRunning(on: boolean) {
    if (on === this.running) return;
    this.running = on;
    if (on) this.frame = requestAnimationFrame(this.loop);
    else cancelAnimationFrame(this.frame);
  }

  private loop = (now: number) => {
    for (const [name, t] of this.tweens) {
      const k = Math.min(1, (now - t.start) / t.ms);
      t.apply(t.from + (t.to - t.from) * ease(k));
      if (k >= 1) this.tweens.delete(name);
    }
    this.controls.update();
    this.render();
    if (this.running) this.frame = requestAnimationFrame(this.loop);
  };

  private render() {
    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.setRunning(false);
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
