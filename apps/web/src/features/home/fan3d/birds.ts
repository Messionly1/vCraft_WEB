// Chim én 3D: khi quạt khép, én trong tranh tách ra, vỗ cánh bay vòng quanh quạt, để lại vệt
// kim tuyến; khi quạt mở lại, én bay về đúng chỗ trên tranh rồi "đậu" lại thành nét vẽ.
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Points,
  PointsMaterial,
  SphereGeometry,
  Vector3,
} from 'three';

type State = 'home' | 'leaving' | 'flying' | 'returning';

/** Size of a 3D swallow when it sits on the leaf, matching the painted one. */
const HOME_SCALE = 0.42;
const LEAVE_S = 1.4;
const RETURN_S = 1.8;

/** Wing colours, root → tip: cobalt, deep ultramarine, gold leaf. */
const WING_ROOT = new Color('#2F56E0');
const WING_MID = new Color('#1A2A8C');
const WING_TIP = new Color('#F2C14E');

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function shade(t: number, out: Color) {
  return t < 0.6
    ? out.copy(WING_ROOT).lerp(WING_MID, t / 0.6)
    : out.copy(WING_MID).lerp(WING_TIP, (t - 0.6) / 0.4);
}

/** A fan of triangles from `root` round `outline`, coloured by distance along `reach`. */
function fanShape(root: number[], outline: number[][], reach: (p: number[]) => number) {
  const pos: number[] = [];
  const col: number[] = [];
  const c = new Color();
  const push = (p: number[]) => {
    pos.push(p[0]!, p[1]!, p[2]!);
    shade(clamp01(reach(p)), c);
    col.push(c.r, c.g, c.b);
  };
  for (let i = 0; i < outline.length - 1; i++) {
    push(root);
    push(outline[i]!);
    push(outline[i + 1]!);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** A swept swallow wing in the XZ plane, root at the origin so it flaps around Z. */
function wing(side: 1 | -1) {
  const outline = [
    [0, 0, 0.022],
    [0.05, 0.004, 0.03],
    [0.11, 0.006, 0.016],
    [0.17, 0.004, -0.018],
    [0.215, 0, -0.06],
    [0.16, 0, -0.05],
    [0.12, 0, -0.052],
    [0.08, 0, -0.042],
    [0.04, 0, -0.04],
    [0, 0, -0.026],
  ].map(([x, y, z]) => [side * x!, y!, z!]);
  return fanShape([0, 0, 0], outline, (p) => Math.abs(p[0]!) / 0.215);
}

/** Long forked tail streamers, gold at the tips. */
function tail() {
  const outline = [
    [-0.012, 0, -0.03],
    [-0.05, 0, -0.12],
    [-0.068, 0, -0.19],
    [-0.012, 0, -0.07],
    [0, 0, -0.06],
    [0.012, 0, -0.07],
    [0.068, 0, -0.19],
    [0.05, 0, -0.12],
    [0.012, 0, -0.03],
  ];
  return fanShape([0, 0, -0.025], outline, (p) => (-p[2]! - 0.03) / 0.16);
}

/** A soft round spark with a faint four-point glint, for the gold trail. */
function sparkTexture() {
  const el = document.createElement('canvas');
  el.width = el.height = 64;
  const ctx = el.getContext('2d')!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,255,255,0.85)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  ctx.fillRect(30, 4, 4, 56);
  ctx.fillRect(4, 30, 56, 4);
  return new CanvasTexture(el);
}

const SPARKS = 420;
const GOLDS = ['#C8901A', '#E9B42F', '#B06A12', '#E8577A'].map((c) => new Color(c));

/** Gold leaf dust: a fixed pool of points that drift, fall and fade. */
class Sparks {
  readonly points: Points;
  private pos = new Float32Array(SPARKS * 3);
  private col = new Float32Array(SPARKS * 4);
  private vel = new Float32Array(SPARKS * 3);
  private life = new Float32Array(SPARKS);
  private span = new Float32Array(SPARKS);
  private tint = new Uint8Array(SPARKS);
  private next = 0;
  private live = false;

  constructor() {
    const g = new BufferGeometry();
    // Shares the typed arrays (Float32BufferAttribute would copy them).
    g.setAttribute('position', new BufferAttribute(this.pos, 3));
    g.setAttribute('color', new BufferAttribute(this.col, 4));
    this.points = new Points(
      g,
      new PointsMaterial({
        size: 0.11,
        map: sparkTexture(),
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        sizeAttenuation: true,
      }),
    );
    this.points.frustumCulled = false;
  }

  emit(at: Vector3, count: number, speed: number) {
    for (let n = 0; n < count; n++) {
      const i = this.next;
      this.next = (this.next + 1) % SPARKS;
      this.pos[i * 3] = at.x;
      this.pos[i * 3 + 1] = at.y;
      this.pos[i * 3 + 2] = at.z;
      this.vel[i * 3] = (Math.random() - 0.5) * speed;
      this.vel[i * 3 + 1] = (Math.random() - 0.3) * speed;
      this.vel[i * 3 + 2] = (Math.random() - 0.5) * speed;
      this.span[i] = this.life[i] = 0.7 + Math.random() * 0.9;
      this.tint[i] = Math.floor(Math.random() * GOLDS.length);
    }
    this.live = true;
  }

  /** Some dust is still drifting (or its last fade-out frame is still to be drawn). */
  get active() {
    return this.live;
  }

  update(dt: number) {
    if (!this.live) return;
    let alive = false;
    for (let i = 0; i < SPARKS; i++) {
      if (this.life[i]! <= 0) {
        this.col[i * 4 + 3] = 0;
        continue;
      }
      alive = true;
      const life = (this.life[i]! -= dt);
      this.vel[i * 3 + 1]! -= 0.25 * dt;
      for (let k = 0; k < 3; k++) {
        this.vel[i * 3 + k]! *= 1 - 1.6 * dt;
        this.pos[i * 3 + k]! += this.vel[i * 3 + k]! * dt;
      }
      const c = GOLDS[this.tint[i]!]!;
      const k = clamp01(life / this.span[i]!);
      this.col[i * 4] = c.r;
      this.col[i * 4 + 1] = c.g;
      this.col[i * 4 + 2] = c.b;
      // Twinkle as it fades.
      this.col[i * 4 + 3] = k * (0.65 + 0.35 * Math.sin(life * 40 + i));
    }
    const g = this.points.geometry;
    g.attributes.position!.needsUpdate = true;
    g.attributes.color!.needsUpdate = true;
    // One last upload with every alpha at 0, then rest.
    this.live = alive;
  }
}

interface Bird {
  group: Group;
  left: Mesh;
  right: Mesh;
  state: State;
  t0: number;
  from: Vector3;
  last: Vector3;
  /** Flight size, orbit radius, height and pace: each bird a little different. */
  size: number;
  ring: number;
  lift: number;
  pace: number;
  trail: number;
}

export class Flock {
  readonly root = new Group();
  private birds: Bird[] = [];
  private sparks = new Sparks();
  private time = 0;
  private ahead = new Vector3();
  private tailAt = new Vector3();

  constructor(count: number) {
    const plumage = new MeshPhysicalMaterial({
      color: '#2443C4',
      roughness: 0.28,
      metalness: 0.45,
      iridescence: 1,
      iridescenceIOR: 1.6,
      iridescenceThicknessRange: [260, 640],
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
    });
    const feathers = new MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.32,
      metalness: 0.4,
      iridescence: 0.85,
      iridescenceIOR: 1.5,
      iridescenceThicknessRange: [240, 620],
      side: DoubleSide,
    });
    const belly = new MeshStandardMaterial({ color: '#FFF6E8', roughness: 0.6 });
    const throat = new MeshStandardMaterial({
      color: '#F0462A',
      emissive: '#7A1206',
      emissiveIntensity: 0.35,
      roughness: 0.45,
    });
    const eye = new MeshStandardMaterial({ color: '#0C0C14', roughness: 0.1, metalness: 0.2 });
    const sphere = new SphereGeometry(1, 18, 14);
    const left = wing(-1);
    const right = wing(1);
    const tailGeometry = tail();
    for (let i = 0; i < count; i++) {
      const group = new Group();
      const body = new Mesh(sphere, plumage);
      body.scale.set(0.019, 0.017, 0.05);
      const head = new Mesh(sphere, plumage);
      head.scale.setScalar(0.016);
      head.position.set(0, 0.004, 0.046);
      const chest = new Mesh(sphere, belly);
      chest.scale.set(0.015, 0.012, 0.035);
      chest.position.set(0, -0.006, -0.002);
      const red = new Mesh(sphere, throat);
      red.scale.set(0.011, 0.009, 0.01);
      red.position.set(0, -0.004, 0.052);
      const eyes = [-1, 1].map((s) => {
        const e = new Mesh(sphere, eye);
        e.scale.setScalar(0.0032);
        e.position.set(s * 0.011, 0.009, 0.054);
        return e;
      });
      const l = new Mesh(left, feathers);
      const r = new Mesh(right, feathers);
      const t = new Mesh(tailGeometry, feathers);
      for (const m of [body, head, chest, red, l, r, t]) m.castShadow = true;
      group.add(body, head, chest, red, ...eyes, l, r, t);
      group.visible = false;
      this.root.add(group);
      this.birds.push({
        group,
        left: l,
        right: r,
        state: 'home',
        t0: 0,
        from: new Vector3(),
        last: new Vector3(),
        size: 0.85 + ((i * 37) % 30) / 100,
        ring: 1.05 + ((i * 53) % 40) / 100,
        lift: 0.45 + ((i * 29) % 40) / 100,
        pace: 0.6 + ((i * 17) % 30) / 100,
        trail: 0,
      });
    }
    this.root.add(this.sparks.points);
  }

  get home() {
    return this.birds.every((b) => b.state === 'home');
  }

  /** Every bird is home and the last gold dust has faded: nothing left to animate. */
  get still() {
    return this.home && !this.sparks.active;
  }

  /** Put every bird back on the painting at once (a new design was chosen). */
  reset() {
    for (const b of this.birds) {
      b.state = 'home';
      b.group.visible = false;
    }
  }

  get airborne() {
    return this.birds.some((b) => b.state === 'leaving' || b.state === 'flying');
  }

  /** A loose, swooping orbit round the fan, each bird on its own phase, height and pace. */
  private orbit(i: number, t: number, out: Vector3) {
    const b = this.birds[i]!;
    const theta = t * b.pace + (i * Math.PI * 2) / this.birds.length;
    const radius = b.ring + 0.18 * Math.sin(t * 0.7 + i * 1.7);
    return out.set(
      radius * Math.sin(theta),
      b.lift + 0.3 * Math.sin(t * 1.1 + i * 1.9) + 0.12 * Math.sin(theta * 2),
      radius * Math.cos(theta) * 0.9,
    );
  }

  release(homeOf: (i: number, out: Vector3) => Vector3) {
    this.birds.forEach((b, i) => {
      homeOf(i, b.from);
      b.group.position.copy(b.from);
      b.last.copy(b.from);
      b.group.scale.setScalar(HOME_SCALE);
      b.group.visible = true;
      b.state = 'leaving';
      // Staggered take-off, each with a puff of gold leaf from the painting.
      b.t0 = this.time + i * 0.16;
      this.sparks.emit(b.from, 26, 0.9);
    });
  }

  recall() {
    this.birds.forEach((b, i) => {
      if (b.state === 'home') return;
      b.from.copy(b.group.position);
      b.state = 'returning';
      b.t0 = this.time + i * 0.12;
    });
  }

  /** Advance by `dt` seconds. Returns true on the frame the last bird lands. */
  update(dt: number, homeOf: (i: number, out: Vector3) => Vector3): boolean {
    this.time += dt;
    const t = this.time;
    let landed = false;
    this.sparks.update(dt);
    this.birds.forEach((b, i) => {
      if (b.state === 'home') return;
      const pos = b.group.position;
      let flap = 0.9;
      if (b.state === 'leaving') {
        const k = clamp01((t - b.t0) / LEAVE_S);
        this.orbit(i, t, this.ahead);
        pos.lerpVectors(b.from, this.ahead, ease(k));
        b.group.scale.setScalar(HOME_SCALE + (b.size - HOME_SCALE) * k);
        if (k >= 1) b.state = 'flying';
      } else if (b.state === 'flying') {
        this.orbit(i, t, pos);
      } else {
        const k = clamp01((t - b.t0) / RETURN_S);
        homeOf(i, this.ahead);
        pos.lerpVectors(b.from, this.ahead, ease(k));
        b.group.scale.setScalar(b.size - (b.size - HOME_SCALE) * k);
        flap = k > 0.75 ? 0.15 : 0.75;
        if (k >= 1) {
          b.state = 'home';
          b.group.visible = false;
          this.sparks.emit(pos, 14, 0.4);
          if (this.home) landed = true;
        }
      }
      // Face the direction of travel and bank into the turn.
      this.ahead.subVectors(pos, b.last);
      const moving = this.ahead.lengthSq() > 1e-8;
      if (moving) {
        this.ahead.add(pos);
        b.group.lookAt(this.ahead);
        if (b.state === 'flying') b.group.rotateZ(-0.5);
      }
      b.last.copy(pos);
      // A ribbon of gold dust off the tail.
      b.trail += dt;
      if (moving && b.state !== 'returning' && b.trail > 0.035) {
        b.trail = 0;
        b.group.updateMatrixWorld();
        this.tailAt.set(0, 0, -0.1).applyMatrix4(b.group.matrixWorld);
        this.sparks.emit(this.tailAt, 3, 0.16);
      }
      // Quick wing beats with short glides.
      const beat = Math.sin(t * 17 + i * 1.3) * flap * (Math.sin(t * 1.7 + i) > -0.6 ? 1 : 0.2);
      b.left.rotation.z = -beat;
      b.right.rotation.z = beat;
    });
    return landed;
  }

  /** Hide the 3D birds at once (for the snapshot). */
  setVisible(on: boolean) {
    this.root.visible = on;
  }
}
