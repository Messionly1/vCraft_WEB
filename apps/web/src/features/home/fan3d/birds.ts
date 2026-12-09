// Chim én 3D: khi quạt khép, én trong tranh tách ra, vỗ cánh bay vòng quanh quạt;
// khi quạt mở lại, én bay về đúng chỗ trên tranh rồi "đậu" lại thành nét vẽ.
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  Vector3,
} from 'three';

type State = 'home' | 'leaving' | 'flying' | 'returning';

/** Size of a 3D swallow when it sits on the leaf, matching the painted one. */
const HOME_SCALE = 0.42;
const LEAVE_S = 1.4;
const RETURN_S = 1.8;

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function triangles(points: number[]) {
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(points, 3));
  g.computeVertexNormals();
  return g;
}

/** A swept swallow wing in the XZ plane, root at the origin so it flaps around Z. */
function wing(side: 1 | -1) {
  const f = [0, 0, 0.02];
  const tip = [side * 0.16, 0.004, -0.05];
  const trail = [side * 0.07, 0, -0.03];
  const back = [0, 0, -0.022];
  return triangles([...f, ...tip, ...trail, ...f, ...trail, ...back]);
}

function tail() {
  return triangles([
    -0.006, 0, -0.035, -0.045, 0, -0.13, 0, 0, -0.055, 0.006, 0, -0.035, 0, 0, -0.055, 0.045, 0,
    -0.13,
  ]);
}

interface Bird {
  group: Group;
  left: Mesh;
  right: Mesh;
  state: State;
  t0: number;
  from: Vector3;
  last: Vector3;
}

export class Flock {
  readonly root = new Group();
  private birds: Bird[] = [];
  private time = 0;
  private ahead = new Vector3();

  constructor(count: number) {
    const back = new MeshStandardMaterial({
      color: '#1D2B4F',
      roughness: 0.35,
      metalness: 0.25,
      side: DoubleSide,
    });
    const belly = new MeshStandardMaterial({ color: '#F4EEE2', roughness: 0.7 });
    const throat = new MeshStandardMaterial({ color: '#C4442F', roughness: 0.6 });
    const sphere = new SphereGeometry(1, 16, 12);
    const left = wing(-1);
    const right = wing(1);
    const tailGeometry = tail();
    for (let i = 0; i < count; i++) {
      const group = new Group();
      const body = new Mesh(sphere, back);
      body.scale.set(0.017, 0.015, 0.046);
      const head = new Mesh(sphere, back);
      head.scale.setScalar(0.014);
      head.position.set(0, 0.003, 0.042);
      const chest = new Mesh(sphere, belly);
      chest.scale.set(0.013, 0.011, 0.032);
      chest.position.set(0, -0.005, -0.002);
      const red = new Mesh(sphere, throat);
      red.scale.setScalar(0.009);
      red.position.set(0, -0.004, 0.036);
      const l = new Mesh(left, back);
      const r = new Mesh(right, back);
      const t = new Mesh(tailGeometry, back);
      for (const m of [body, head, chest, red, l, r, t]) m.castShadow = true;
      group.add(body, head, chest, red, l, r, t);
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
      });
    }
  }

  get home() {
    return this.birds.every((b) => b.state === 'home');
  }

  get airborne() {
    return this.birds.some((b) => b.state === 'leaving' || b.state === 'flying');
  }

  /** A loose orbit round the fan, each bird on its own phase and height. */
  private orbit(i: number, t: number, out: Vector3) {
    const theta = t * 0.75 + i * 2.09;
    const radius = 1.2 + 0.14 * Math.sin(t * 0.6 + i);
    return out.set(
      radius * Math.sin(theta),
      0.62 + 0.28 * Math.sin(t * 1.1 + i * 1.9),
      radius * Math.cos(theta),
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
      // Staggered take-off.
      b.t0 = this.time + i * 0.18;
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
    this.birds.forEach((b, i) => {
      if (b.state === 'home') return;
      const pos = b.group.position;
      let flap = 0.85;
      if (b.state === 'leaving') {
        const k = clamp01((t - b.t0) / LEAVE_S);
        this.orbit(i, t, this.ahead);
        pos.lerpVectors(b.from, this.ahead, ease(k));
        b.group.scale.setScalar(HOME_SCALE + (1 - HOME_SCALE) * k);
        if (k >= 1) b.state = 'flying';
      } else if (b.state === 'flying') {
        this.orbit(i, t, pos);
      } else {
        const k = clamp01((t - b.t0) / RETURN_S);
        homeOf(i, this.ahead);
        pos.lerpVectors(b.from, this.ahead, ease(k));
        b.group.scale.setScalar(1 - (1 - HOME_SCALE) * k);
        flap = k > 0.75 ? 0.15 : 0.7;
        if (k >= 1) {
          b.state = 'home';
          b.group.visible = false;
          if (this.home) landed = true;
        }
      }
      // Face the direction of travel and lean into the turn.
      this.ahead.subVectors(pos, b.last);
      if (this.ahead.lengthSq() > 1e-8) {
        this.ahead.add(pos);
        b.group.lookAt(this.ahead);
        if (b.state === 'flying') b.group.rotateZ(-0.45);
      }
      b.last.copy(pos);
      // Quick wing beats with short glides.
      const beat = Math.sin(t * 17 + i * 1.3) * flap * (Math.sin(t * 1.7 + i) > -0.6 ? 1 : 0.2);
      b.left.rotation.z = -beat;
      b.right.rotation.z = beat;
    });
    return landed;
  }

  /** Hide the 3D birds at once (for the snapshot) and say whether they were showing. */
  setVisible(on: boolean) {
    this.root.visible = on;
  }
}
