// Chiếc quạt 3D của "Hộ chiếu chiếc quạt". Tách riêng để three.js chỉ tải khi trang truy xuất có nhật ký.
import { useEffect, useRef, useState } from 'react';
import { FanScene } from '../home/fan3d/FanScene';
import type { CameraPose, FanBuild } from '../home/fan3d/layers';
import { fontsReady } from '../home/fan3d/textures';
import type { PassportFocus } from './passport';

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const noop = () => undefined;

// Framed for a square box: the whole open fan stays in view, the camera only leans towards the layer.
const POSES: Record<PassportFocus, CameraPose> = {
  overview: { position: [0, 0.75, 4.3], target: [0, 0.42, 0] },
  ribs: { position: [-1.5, 0.95, 3.9], target: [0, 0.4, 0] },
  rivet: { position: [0.75, 0.5, 3], target: [0, 0.28, 0] },
  art: { position: [0.2, 0.8, 4], target: [0, 0.46, 0] },
};

export default function FanPassport3D({
  build,
  focus,
  onFail,
}: {
  build: FanBuild;
  focus: PassportFocus;
  /** WebGL is unavailable: the page falls back to the flat fan. */
  onFail: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<FanScene>();
  const [ready, setReady] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let disposed = false;
    let observer: IntersectionObserver | undefined;
    void fontsReady().then(() => {
      if (disposed) return;
      try {
        const s = new FanScene(
          el,
          { onHover: noop, onSelect: noop, onGrab: noop },
          reducedMotion(),
        );
        scene.current = s;
        s.goTo(POSES.overview, false);
        // Phones scroll the log through the fan; a mouse may turn it.
        s.setInteractive(window.matchMedia?.('(pointer: fine)').matches ?? false);
        observer = new IntersectionObserver(([entry]) => s.setRunning(!!entry?.isIntersecting));
        observer.observe(el);
        setReady(true);
      } catch {
        onFail();
      }
    });
    return () => {
      disposed = true;
      observer?.disconnect();
      scene.current?.dispose();
      scene.current = undefined;
    };
  }, [onFail]);

  const { ribs, rivet, leaf, art } = build;
  useEffect(() => {
    const s = scene.current;
    if (!s) return;
    // The page opens on the state already reached; later milestones animate in.
    s.setBuild({ ribs, rivet, leaf, art }, !first.current);
    first.current = false;
  }, [ribs, rivet, leaf, art, ready]);

  useEffect(() => {
    scene.current?.goTo(POSES[focus], true);
  }, [focus, ready]);

  return <canvas ref={canvas} className="block h-full w-full" aria-hidden="true" />;
}
