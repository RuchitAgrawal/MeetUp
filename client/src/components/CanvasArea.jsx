import { useEffect, useRef, useState } from 'react';
import getStroke from 'perfect-freehand';
import { useBoardStore } from '../store/boardStore';
import { useUserStore } from '../store/userStore';

// Convert outline coordinate array to SVG path data string
function getSvgPathFromStroke(stroke) {
  if (!stroke.length) return '';
  const d = stroke.reduce(
    (acc, [x0, y0], i, arr) => {
      const [x1, y1] = arr[(i + 1) % arr.length];
      acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
      return acc;
    },
    ['M', ...stroke[0], 'Q']
  );
  d.push('Z');
  return d.join(' ');
}

// Ephemeral strokes: faint dashed overlay while rendering
const EPHEMERAL_ALPHA = 0.55;

export default function CanvasArea({ roomId }) {
  const canvasRef = useRef(null);

  const strokes = useBoardStore((state) => state.strokes);
  const currentStroke = useBoardStore((state) => state.currentStroke);
  const startStroke = useBoardStore((state) => state.startStroke);
  const updateStroke = useBoardStore((state) => state.updateStroke);
  const endStroke = useBoardStore((state) => state.endStroke);
  const camera = useBoardStore((state) => state.camera);
  const setCamera = useBoardStore((state) => state.setCamera);
  const toolType = useBoardStore((state) => state.toolType);
  const setExportRef = useBoardStore((state) => state.setExportRef);

  const userColor = useUserStore((state) => state.color);
  const userName = useUserStore((state) => state.name);

  // Fix 3: isPanning driven by 'hand' tool OR middle-click/alt-click
  const [isPanning, setIsPanning] = useState(false);
  // Drives canvas repaints while ephemeral strokes are fading
  const [animTick, setAnimTick] = useState(0);
  const rafRef = useRef(null);

  // Register canvas ref for PNG export
  useEffect(() => {
    setExportRef(canvasRef);
  }, [setExportRef]);

  // RAF loop: only active while at least one stroke is fading
  const hasFading = strokes.some((s) => s.isFading);
  useEffect(() => {
    if (!hasFading) {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      return;
    }
    const tick = () => {
      setAnimTick((n) => n + 1);
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [hasFading]);

  // Resize canvas to fill window
  useEffect(() => {
    const canvas = canvasRef.current;
    const setSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    setSize();
    window.addEventListener('resize', setSize);
    return () => window.removeEventListener('resize', setSize);
  }, []);

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(camera.x, camera.y);
    ctx.scale(camera.scale, camera.scale);

    const allStrokes = currentStroke ? [...strokes, currentStroke] : strokes;

    allStrokes.forEach((strokeObj) => {
      const outlinePoints = getStroke(strokeObj.points, {
        size: strokeObj.width || 8,
        thinning: 0.5,
        smoothing: 0.5,
        streamline: 0.5,
      });

      const pathData = getSvgPathFromStroke(outlinePoints);
      if (!pathData) return;
      const path = new Path2D(pathData);

      const isHighlighter = strokeObj.toolType === 'highlighter';
      const isEphemeral = strokeObj.isEphemeral;

      ctx.globalCompositeOperation = isHighlighter ? 'multiply' : 'source-over';
      // Compute alpha — smoothly fade if stroke is in its exit animation
      let alpha = isHighlighter ? 0.35 : isEphemeral ? EPHEMERAL_ALPHA : 1.0;
      if (strokeObj.isFading && strokeObj.fadeStartTime) {
        const elapsed = Date.now() - strokeObj.fadeStartTime;
        const progress = Math.min(elapsed / strokeObj.fadeDuration, 1);
        const baseAlpha = isHighlighter ? 0.35 : EPHEMERAL_ALPHA;
        alpha = baseAlpha * (1 - progress);
      }
      ctx.globalAlpha = alpha;

      if (isEphemeral) {
        // Dashed-band visual indicator for ephemeral strokes
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = strokeObj.color;
        ctx.lineWidth = 1 / camera.scale;
        ctx.stroke(path);
        ctx.setLineDash([]);
      }

      ctx.fillStyle = strokeObj.color;
      ctx.fill(path);

      // Reset
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1.0;
    });

    ctx.restore();
  }, [strokes, currentStroke, camera, animTick]);

  // Helper: Screen → World coords
  const getWorldCoords = (clientX, clientY) => [
    (clientX - camera.x) / camera.scale,
    (clientY - camera.y) / camera.scale
  ];

  const handlePointerDown = (e) => {
    // Middle-click, Alt-click, OR Hand tool triggers panning
    if (e.button === 1 || e.buttons === 4 || e.altKey || toolType === 'hand') {
      setIsPanning(true);
      e.target.setPointerCapture(e.pointerId);
      return;
    }

    if (e.button !== 0) return;

    e.target.setPointerCapture(e.pointerId);
    const [worldX, worldY] = getWorldCoords(e.clientX, e.clientY);
    startStroke([worldX, worldY, e.pressure || 0.5]);
  };

  const handlePointerMove = (e) => {
    const [worldX, worldY] = getWorldCoords(e.clientX, e.clientY);

    // Throttled cursor broadcast
    import('../socket').then(({ socket }) => {
      socket.emit('cursor-move', {
        roomId,
        cursor: { x: worldX, y: worldY, color: userColor, name: userName }
      });
    });

    if (isPanning) {
      setCamera((prev) => ({
        ...prev,
        x: prev.x + e.movementX,
        y: prev.y + e.movementY
      }));
      return;
    }

    if (e.buttons !== 1) return;
    updateStroke([worldX, worldY, e.pressure || 0.5]);
  };

  const handlePointerUp = (e) => {
    if (isPanning) {
      setIsPanning(false);
      return;
    }

    if (currentStroke) {
      import('../socket').then(({ socket }) => {
        socket.emit('draw-stroke', { roomId, stroke: currentStroke });
      });
    }
    endStroke();
  };

  const handleWheel = (e) => {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey) {
      // Pinch / Ctrl+Scroll → Zoom
      const zoomSensitivity = 0.005;
      const zoomDelta = -e.deltaY * zoomSensitivity;
      setCamera((prev) => {
        const newScale = Math.min(Math.max(0.05, prev.scale + zoomDelta), 8);
        const scaleRatio = newScale / prev.scale;
        return {
          x: e.clientX - (e.clientX - prev.x) * scaleRatio,
          y: e.clientY - (e.clientY - prev.y) * scaleRatio,
          scale: newScale
        };
      });
    } else {
      // 2-finger trackpad pan
      setCamera((prev) => ({
        ...prev,
        x: prev.x - e.deltaX,
        y: prev.y - e.deltaY
      }));
    }
  };

  const handleContextMenu = (e) => e.preventDefault();

  // Cursor logic: hand tool = grab/grabbing, panning = grabbing, else crosshair
  const getCursor = () => {
    if (isPanning) return 'grabbing';
    if (toolType === 'hand') return 'grab';
    return 'crosshair';
  };

  return (
    <canvas
      ref={canvasRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onWheel={handleWheel}
      onContextMenu={handleContextMenu}
      style={{
        display: 'block',
        width: '100%',
        height: '100%',
        cursor: getCursor(),
        touchAction: 'none',
        backgroundColor: 'transparent'
      }}
    />
  );
}
