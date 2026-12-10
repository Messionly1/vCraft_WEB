// Khép quạt: các phần sống của tranh rời lá quạt, mở quạt: bay về đúng chỗ cũ.
// - Sơn thủy: lá trúc rời thân (thân trúc trơ lại), bay thành một dải theo gió, rồi về gắn lại từng lá.
// - Hoa đào: hoa, nụ, lá non, cánh rơi rời cành, thành vòng hoa xuân quanh quạt, rồi về nở lại trên cành.
// - Thư pháp: từng nét của mỗi chữ tách ra, trôi thành hàng quanh quạt (luôn quay mặt về người xem),
//   rồi ghép dần lại theo thứ tự viết.
// Trên không, mọi mảnh đi theo một dòng chảy chung để cả đàn có hình, không tản loạn.
import {
  CanvasTexture,
  DoubleSide,
  Euler,
  Group,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  SRGBColorSpace,
  Vector3,
} from 'three';
import type { FanDesign } from './design';
import { cutElement, cutStrokes, flyingIds, type Cutout } from './textures';

type State = 'home' | 'leaving' | 'flying' | 'returning' | 'landed';
type Kind = 'leaf' | 'bloom' | 'stroke';

/** World position of polar spot (r, deg) on the leaf as it is folded right now. */
export type SpotAt = (r: number, deg: number, out: Vector3) => Vector3;

const LEAVE_S = 1.8;
const RETURN_S = 1.8;
/**
 * Share of the flight spent handing over between the card and the painting: the card fades
 * in as it peels off the leaf and fades out as it touches down, while the same pixels fade the
 * other way on the leaf's own (pleated, lit) surface. So nothing ever sits flat on the folds.
 */
const PEEL = 0.18;
const SETTLE = 0.24;

/** The shared current each pattern's pieces ride round the fan. */
interface Stream {
  /** Ellipse radii across and in depth, height, and its wave. */
  rx: number;
  rz: number;
  y: number;
  wave: number;
  waves: number;
  /** Share of the loop the flock stretches over, and its speed (rad/s). */
  spread: number;
  speed: number;
  /** How far each piece strays from the line, and its size in the air. */
  jitter: number;
  grow: number;
  /** Seconds over which the whole flock leaves, and comes home. */
  leaveSpan: number;
  returnSpan: number;
}

const STREAMS: Record<FanDesign['pattern'], Stream> = {
  'son-thuy': {
    rx: 1.0,
    rz: 0.55,
    y: 0.62,
    wave: 0.2,
    waves: 2,
    spread: 0.55,
    speed: 0.32,
    jitter: 0.06,
    grow: 1.25,
    leaveSpan: 1.1,
    returnSpan: 1.4,
  },
  'hoa-dao': {
    rx: 0.95,
    rz: 0.6,
    y: 0.56,
    wave: 0.14,
    waves: 3,
    spread: 0.92,
    speed: 0.22,
    jitter: 0.09,
    grow: 1.15,
    leaveSpan: 1.2,
    returnSpan: 1.8,
  },
  'thu-phap': {
    rx: 1.0,
    rz: 0.5,
    y: 0.6,
    wave: 0.1,
    waves: 2,
    spread: 0.85,
    speed: 0.18,
    jitter: 0.03,
    grow: 0.85,
    leaveSpan: 1.0,
    returnSpan: 2.4,
  },
};

const smooth = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

interface Card {
  cut: Cutout;
  /** How much of it shows on the leaf right now, 0…1. */
  onLeaf: number;
  kind: Kind;
  mesh: Mesh;
  material: MeshStandardMaterial;
  r: number;
  deg: number;
  /** Place along the stream (0…1) and personal phase. */
  slot: number;
  phase: number;
  order: number;
  state: State;
  t0: number;
  from: Vector3;
  fromQ: Quaternion;
  fromScale: number;
}

export class Motifs {
  readonly root = new Group();
  /** Element ids that leave the painting (they are left out of it while away). */
  ids: string[] = [];
  private cards: Card[] = [];
  private stream: Stream;
  private time = 0;
  private prepared = false;
  private work?: Generator<void>;
  private disposables: { dispose(): void }[] = [];
  private v = new Vector3();
  private w = new Vector3();
  private ctrl = new Vector3();
  private q = new Quaternion();
  private homeQ = new Quaternion();
  private euler = new Euler();
  private probe = new Object3D();

  constructor(private design: FanDesign) {
    this.stream = STREAMS[design.pattern];
  }

  get ready() {
    return this.prepared;
  }

  /** Cut the moving parts out of the painting now, all at once (the fan is closing). */
  prepare() {
    if (this.prepared) return;
    this.work ??= this.cut();
    while (!this.work.next().done);
    this.prepared = true;
  }

  /**
   * Cut a little more of the painting, until `until` (performance.now() time): the cutting is
   * spread over idle moments so no single frame pays for all of it. True once everything is cut.
   */
  prepareSome(until: number) {
    if (this.prepared) return true;
    this.work ??= this.cut();
    while (performance.now() < until) {
      if (this.work.next().done) {
        this.prepared = true;
        return true;
      }
    }
    return false;
  }

  private *cut(): Generator<void> {
    this.ids = flyingIds(this.design);
    yield;
    const kind: Kind =
      this.design.pattern === 'thu-phap'
        ? 'stroke'
        : this.design.pattern === 'hoa-dao'
          ? 'bloom'
          : 'leaf';
    const cutouts: Cutout[] = [];
    for (const [i, id] of this.ids.entries()) {
      if (kind === 'stroke') cutouts.push(...(yield* cutStrokes(this.design, id, i * 1000)));
      else {
        const c = cutElement(this.design, id, i);
        if (c) cutouts.push(c);
      }
      yield;
    }
    cutouts.sort((a, b) => a.order - b.order);
    const n = cutouts.length;
    cutouts.forEach((c, i) => {
      const map = new CanvasTexture(c.canvas);
      map.colorSpace = SRGBColorSpace;
      const material = new MeshStandardMaterial({
        map,
        transparent: true,
        depthWrite: false,
        side: DoubleSide,
        roughness: 0.82,
      });
      const geometry = new PlaneGeometry(c.width, c.height);
      this.disposables.push(map, material, geometry);
      const mesh = new Mesh(geometry, material);
      mesh.visible = false;
      this.root.add(mesh);
      this.cards.push({
        cut: c,
        onLeaf: 0,
        kind,
        mesh,
        material,
        r: c.r,
        deg: c.deg,
        // Strokes keep writing order along the stream, so the words read as they pass.
        slot: kind === 'stroke' ? i / Math.max(1, n - 1) : (i * 0.618) % 1,
        phase: i * 2.399,
        order: i,
        state: 'home',
        t0: 0,
        from: new Vector3(),
        fromQ: new Quaternion(),
        fromScale: 1,
      });
    });
  }

  get home() {
    return this.cards.every((c) => c.state === 'home');
  }

  /** Where card c rides in the stream at time t. */
  private inStream(c: Card, t: number, out: Vector3) {
    const s = this.stream;
    const angle = t * s.speed - c.slot * s.spread * Math.PI * 2;
    const j = s.jitter;
    return out.set(
      s.rx * Math.sin(angle) + j * Math.sin(t * 1.3 + c.phase),
      s.y + s.wave * Math.sin(s.waves * angle + 0.6) + j * Math.sin(t * 0.9 + c.phase * 1.7),
      s.rz * Math.cos(angle) + j * Math.cos(t * 1.1 + c.phase),
    );
  }

  /** How card c turns in the air: leaves flutter, blossoms spin slowly, strokes face the viewer. */
  private airTurn(c: Card, t: number, at: Vector3, eye: Vector3, out: Quaternion) {
    const ph = c.phase;
    if (c.kind === 'stroke') {
      this.probe.position.copy(at);
      this.probe.lookAt(eye);
      this.probe.rotateZ(0.12 * Math.sin(t * 0.7 + ph));
      return out.copy(this.probe.quaternion);
    }
    if (c.kind === 'leaf') {
      this.euler.set(0.5 * Math.sin(t * 1.3 + ph), 0.9 * Math.sin(t * 0.7 + ph), t * 0.25 + ph);
    } else {
      this.euler.set(0.45 * Math.sin(t * 0.8 + ph), 0.45 * Math.cos(t * 0.6 + ph), t * 0.5 + ph);
    }
    return out.setFromEuler(this.euler);
  }

  /** Lying flat on the leaf where it was painted, turned with the fold. */
  private homeTurn(c: Card, at: Vector3, out: Quaternion) {
    const turn = (c.deg * Math.PI) / 180 - Math.atan2(at.x, Math.max(0.01, at.y));
    return out.setFromEuler(this.euler.set(0, 0, turn));
  }

  /** Quadratic curve from a through ctrl to b. */
  private curve(a: Vector3, ctrl: Vector3, b: Vector3, k: number, out: Vector3) {
    const u = 1 - k;
    return out.set(
      u * u * a.x + 2 * u * k * ctrl.x + k * k * b.x,
      u * u * a.y + 2 * u * k * ctrl.y + k * k * b.y,
      u * u * a.z + 2 * u * k * ctrl.z + k * k * b.z,
    );
  }

  release(spotAt: SpotAt) {
    this.prepare();
    const n = this.cards.length;
    for (const c of this.cards) {
      if (c.state === 'leaving' || c.state === 'flying') continue;
      if (c.state === 'home') {
        spotAt(c.r, c.deg, c.from);
        this.homeTurn(c, c.from, c.fromQ);
        c.fromScale = 1;
        c.mesh.position.copy(c.from);
        c.mesh.quaternion.copy(c.fromQ);
        c.mesh.scale.setScalar(1);
        c.material.opacity = 0;
        c.onLeaf = 1;
        c.mesh.visible = true;
        // Leaves go from the tips, blossoms from the outer twigs, strokes from the last word.
        c.t0 = this.time + ((n - 1 - c.order) / Math.max(1, n - 1)) * this.stream.leaveSpan;
      } else {
        // Closed again before they settled: turn round from wherever they are.
        c.from.copy(c.mesh.position);
        c.fromQ.copy(c.mesh.quaternion);
        c.fromScale = c.mesh.scale.x;
        c.t0 = this.time - (c.state === 'landed' ? 0 : PEEL * LEAVE_S);
        if (c.state === 'landed') {
          // Already back on the leaf: peel it off again like the first time.
          c.material.opacity = 0;
          c.onLeaf = 1;
          c.mesh.visible = true;
        } else {
          c.material.opacity = 1;
          c.onLeaf = 0;
        }
      }
      c.state = 'leaving';
    }
  }

  recall() {
    const n = this.cards.length;
    for (const c of this.cards) {
      if (c.state !== 'leaving' && c.state !== 'flying') continue;
      c.from.copy(c.mesh.position);
      c.fromQ.copy(c.mesh.quaternion);
      c.fromScale = c.mesh.scale.x;
      c.state = 'returning';
      // Back in painting order: the trunk blooms outwards, the words are written again.
      c.t0 = this.time + (c.order / Math.max(1, n - 1)) * this.stream.returnSpan;
    }
  }

  /** All have landed and the leaf has been repainted with them: put them away. */
  settle() {
    for (const c of this.cards) {
      if (c.state !== 'landed') continue;
      c.state = 'home';
      c.onLeaf = 0;
      c.mesh.visible = false;
    }
  }

  /** A key that changes whenever the overlay on the leaf needs redrawing. */
  overlayKey() {
    let key = '';
    for (const c of this.cards) key += c.onLeaf > 0 ? Math.round(c.onLeaf * 20).toString(36) : '-';
    return key;
  }

  /** Draw what is on the leaf (waiting to leave, or just landed) at `scale` of the leaf canvas. */
  drawOverlay(ctx: CanvasRenderingContext2D, scale: number) {
    for (const c of this.cards) {
      if (c.onLeaf <= 0) continue;
      ctx.globalAlpha = c.onLeaf;
      ctx.drawImage(
        c.cut.canvas,
        c.cut.x * scale,
        c.cut.y * scale,
        c.cut.canvas.width * scale,
        c.cut.canvas.height * scale,
      );
    }
    ctx.globalAlpha = 1;
  }

  /** Advance by `dt` seconds. Returns true on the frame the last card lands on the leaf. */
  update(dt: number, spotAt: SpotAt, eye: Vector3): boolean {
    this.time += dt;
    const t = this.time;
    let returning = false;
    let landed = false;
    for (const c of this.cards) {
      const mesh = c.mesh;
      switch (c.state) {
        case 'home':
          continue;
        case 'leaving':
        case 'flying': {
          const k = clamp01((t - c.t0) / LEAVE_S);
          if (k <= 0) {
            // Waiting its turn, still painted on the (folding) leaf.
            spotAt(c.r, c.deg, mesh.position);
            this.homeTurn(c, mesh.position, mesh.quaternion);
            c.from.copy(mesh.position);
            c.fromQ.copy(mesh.quaternion);
            continue;
          }
          const peel = clamp01(k / PEEL);
          c.material.opacity = peel;
          c.onLeaf = 1 - peel;
          const e = smooth(k);
          this.inStream(c, t, this.v);
          // Lift off towards the viewer and up, then glide into the stream.
          this.ctrl.set(c.from.x * 1.25, c.from.y + 0.3, c.from.z + 0.45);
          this.curve(c.from, this.ctrl, this.v, e, mesh.position);
          this.airTurn(c, t, mesh.position, eye, this.q);
          mesh.quaternion.slerpQuaternions(c.fromQ, this.q, e);
          mesh.scale.setScalar(c.fromScale + (this.stream.grow - c.fromScale) * e);
          if (k >= 1) c.state = 'flying';
          break;
        }
        case 'returning': {
          const k = clamp01((t - c.t0) / RETURN_S);
          if (k <= 0) {
            // Still riding the stream until its turn comes.
            this.inStream(c, t, mesh.position);
            this.airTurn(c, t, mesh.position, eye, mesh.quaternion);
            c.from.copy(mesh.position);
            c.fromQ.copy(mesh.quaternion);
            returning = true;
            continue;
          }
          const e = smooth(k);
          spotAt(c.r, c.deg, this.w);
          // Swing in from the front and settle softly onto the leaf.
          this.ctrl.addVectors(c.from, this.w).multiplyScalar(0.5);
          this.ctrl.z += 0.4;
          this.ctrl.y += 0.12;
          this.curve(c.from, this.ctrl, this.w, e, mesh.position);
          this.homeTurn(c, this.w, this.homeQ);
          mesh.quaternion.slerpQuaternions(c.fromQ, this.homeQ, e);
          mesh.scale.setScalar(c.fromScale + (1 - c.fromScale) * e);
          const touch = clamp01((k - (1 - SETTLE)) / SETTLE);
          c.material.opacity = 1 - touch;
          c.onLeaf = touch;
          if (k >= 1) {
            c.state = 'landed';
            mesh.visible = false;
          } else returning = true;
          break;
        }
        case 'landed':
          break;
      }
    }
    if (!returning && this.cards.some((c) => c.state === 'landed')) {
      landed = this.cards.every((c) => c.state === 'landed' || c.state === 'home');
    }
    return landed;
  }

  /** Put everything back on the painting at once. */
  reset() {
    for (const c of this.cards) {
      c.state = 'home';
      c.mesh.visible = false;
    }
  }

  setVisible(on: boolean) {
    this.root.visible = on;
  }

  dispose() {
    this.root.removeFromParent();
    for (const d of this.disposables) d.dispose();
  }
}
