/**
 * DPR-capped (<=2) 2D Canvas sequence renderer with object-fit: cover math.
 * Draws only when the resolved frame index changes or when forced (resize/late-load).
 */

/**
 * Draw an image onto a 2D canvas using object-fit: cover math.
 * @param {CanvasRenderingContext2D} ctx
 * @param {HTMLImageElement} img
 * @param {number} canvasWidth
 * @param {number} canvasHeight
 */
export function computeCoverRect(imgW, imgH, canvasWidth, canvasHeight) {
  if (!imgW || !imgH || !canvasWidth || !canvasHeight) {
    return { offsetX: 0, offsetY: 0, drawW: canvasWidth || 0, drawH: canvasHeight || 0 };
  }
  const imgRatio = imgW / imgH;
  const canvasRatio = canvasWidth / canvasHeight;

  let drawW = canvasWidth;
  let drawH = canvasHeight;
  let offsetX = 0;
  let offsetY = 0;

  if (canvasRatio > imgRatio) {
    drawW = canvasWidth;
    drawH = canvasWidth / imgRatio;
    offsetY = (canvasHeight - drawH) * 0.5;
  } else {
    drawH = canvasHeight;
    drawW = canvasHeight * imgRatio;
    offsetX = (canvasWidth - drawW) * 0.5;
  }
  return { offsetX, offsetY, drawW, drawH };
}

export function drawCover(ctx, img, canvasWidth, canvasHeight) {
  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;
  if (!imgW || !imgH || !canvasWidth || !canvasHeight) return;

  const { offsetX, offsetY, drawW, drawH } = computeCoverRect(
    imgW,
    imgH,
    canvasWidth,
    canvasHeight
  );

  ctx.clearRect(0, 0, canvasWidth, canvasHeight);
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
}

/**
 * Map normalized progress [0..1] to a 0-indexed frame number.
 * @param {number} progress
 * @param {number} totalFrames
 * @returns {number}
 */
export function progressToFrame(progress, totalFrames) {
  if (totalFrames <= 1) return 0;
  const clamped = Math.max(0, Math.min(1, progress));
  return Math.round(clamped * (totalFrames - 1));
}

/**
 * Create a canvas sequence renderer bound to a <canvas> element.
 * @param {object} options
 * @param {HTMLCanvasElement} options.canvas
 * @param {object} options.manifest
 * @param {object} options.loader
 * @returns {{ update: (progress: number, direction?: 1 | -1, force?: boolean) => void, resize: () => void, destroy: () => void }}
 */
export function createCanvasSequence({ canvas, manifest, loader, onResize } = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const totalFrames = manifest?.totalFrames ?? 0;
  const sourceWidth = manifest?.width ?? 1280;
  const sourceHeight = manifest?.height ?? 720;

  let cssWidth = 0;
  let cssHeight = 0;
  let lastDrawnFrame = -1;
  let lastRequestedFrame = 0;
  let drawRect = { offsetX: 0, offsetY: 0, drawW: 0, drawH: 0, cssWidth: 0, cssHeight: 0 };

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cssWidth = canvas.clientWidth || window.innerWidth;
    cssHeight = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(cssWidth * dpr);
    canvas.height = Math.round(cssHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    drawRect = {
      ...computeCoverRect(sourceWidth, sourceHeight, cssWidth, cssHeight),
      cssWidth,
      cssHeight,
    };
    lastDrawnFrame = -1;
    update(lastRequestedFrame / Math.max(1, totalFrames - 1), 1, true);
    if (typeof onResize === 'function') {
      onResize(drawRect);
    }
  };

  const update = (progress, direction = 1, force = false) => {
    if (!ctx || totalFrames === 0) return;
    const frameIndex = progressToFrame(progress, totalFrames);
    lastRequestedFrame = frameIndex;
    loader.setPriority(frameIndex, direction);

    if (!force && frameIndex === lastDrawnFrame) return;

    const img = loader.getFrame(frameIndex);
    if (!img) return;

    drawCover(ctx, img, cssWidth, cssHeight);
    lastDrawnFrame = frameIndex;
  };

  window.addEventListener('resize', resize, { passive: true });
  resize();

  const destroy = () => {
    window.removeEventListener('resize', resize);
  };

  return {
    update,
    resize,
    destroy,
    getDrawRect: () => ({ ...drawRect }),
    getState: () => ({
      currentFrameIndex: lastRequestedFrame,
      lastDrawnFrame,
    }),
  };
}
