// Phép tính của kính lúp: ánh xạ điểm trong khung ảnh (object-cover) sang nền phóng to.

export interface LoupeGeometry {
  /** Frame size in CSS px. */
  frameW: number;
  frameH: number;
  /** Natural image size; falls back to the frame when unknown. */
  imageW?: number;
  imageH?: number;
  /** Pointer inside the frame. */
  x: number;
  y: number;
  zoom: number;
  lens: number;
}

/** Zoom that is worth it for this frame: up to the large variant (1.600 px), at least 1.6×. */
export function loupeZoom(frameW: number, imageW?: number) {
  const native = Math.min(imageW ?? 1600, 1600);
  return Math.min(3, Math.max(1.6, native / Math.max(1, frameW)));
}

/**
 * The lens only helps when the file holds clearly more pixels than the frame shows
 * (object-cover); otherwise it just magnifies blur. Unknown size: allow.
 */
export function loupeWorthIt(frameW: number, frameH: number, imageW?: number, imageH?: number) {
  if (!imageW || !imageH || frameW <= 0 || frameH <= 0) return true;
  const cover = Math.max(frameW / imageW, frameH / imageH);
  return cover <= 1 / 1.4;
}

export function loupeBackground({
  frameW,
  frameH,
  imageW,
  imageH,
  x,
  y,
  zoom,
  lens,
}: LoupeGeometry) {
  const iw = imageW || frameW;
  const ih = imageH || frameH;
  // object-cover: scale to fill, centre the overflow.
  const cover = Math.max(frameW / iw, frameH / ih);
  const shownW = iw * cover;
  const shownH = ih * cover;
  const offsetX = (frameW - shownW) / 2;
  const offsetY = (frameH - shownH) / 2;
  return {
    width: shownW * zoom,
    height: shownH * zoom,
    left: lens / 2 - (x - offsetX) * zoom,
    top: lens / 2 - (y - offsetY) * zoom,
  };
}
