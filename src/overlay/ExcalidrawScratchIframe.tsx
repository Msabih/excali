// src/overlay/ExcalidrawScratchIframe.tsx
import React, { useEffect, useRef, useState } from "react";

export type Point = { x: number; y: number; p?: number };

export interface StrokeStyle {
  lineWidth: number;
  lineJoin?: CanvasLineJoin;
  lineCap?: CanvasLineCap;
  globalCompositeOperation?: GlobalCompositeOperation;
}

export interface ExcalidrawScratchIframeProps {
  src: string;
  style?: React.CSSProperties;
  strokeStyle?: StrokeStyle;
  pressureWidth?: boolean;
  minMove?: number;
  onCommitBitmap?: (bitmapCanvas: HTMLCanvasElement) => void;
}

const defaultStyle: StrokeStyle = {
  lineWidth: 3,
  lineJoin: "round",
  lineCap: "round",
  globalCompositeOperation: "source-over",
};

const DEFAULT_MIN_MOVE = 0.75;

export default function ExcalidrawScratchIframe({
  src,
  style,
  strokeStyle = defaultStyle,
  pressureWidth = true,
  minMove = DEFAULT_MIN_MOVE,
  onCommitBitmap,
}: ExcalidrawScratchIframeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const scratchRef = useRef<HTMLCanvasElement>(null);
  const committedRef = useRef<HTMLCanvasElement>(null);

  const [isDrawing, setIsDrawing] = useState(false);
  const [overlayActive, setOverlayActive] = useState(false);

  const pointsRef = useRef<Point[]>([]);
  const dprRef = useRef<number>(1);
  const pointerIdRef = useRef<number | null>(null);

  const minMoveSqRef = useRef<number>(minMove * minMove);

  // Resize canvases on container resize
  const resizeCanvases = () => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    dprRef.current = dpr;

    [scratchRef.current, committedRef.current].forEach((c) => {
      if (!c) return;
      c.width = Math.floor(rect.width * dpr);
      c.height = Math.floor(rect.height * dpr);
      c.style.width = rect.width + "px";
      c.style.height = rect.height + "px";
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    });
  };

  useEffect(() => {
    resizeCanvases();
    const ro = new ResizeObserver(resizeCanvases);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener("resize", resizeCanvases);
    return () => {
      window.removeEventListener("resize", resizeCanvases);
      ro.disconnect();
    };
  }, []);

  // Utilities
  const toLocal = (e: PointerEvent): Point => {
    const scratch = scratchRef.current!;
    const rect = scratch.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const p = e.pressure && e.pressure > 0 ? e.pressure : 0.5;
    return { x, y, p };
  };

  const distSq = (a: Point, b: Point) => {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    return dx * dx + dy * dy;
  };

  const applyStrokeStyle = (
    ctx: CanvasRenderingContext2D,
    base: StrokeStyle,
    p?: number
  ) => {
    const pressureScale =
      pressureWidth && p !== undefined ? 0.75 + p * 0.75 : 1;
    ctx.lineWidth = (base.lineWidth || 2) * pressureScale;
    ctx.lineJoin = base.lineJoin ?? "round";
    ctx.lineCap = base.lineCap ?? "round";
    ctx.globalCompositeOperation =
      base.globalCompositeOperation ?? "source-over";
  };

  const drawStroke = (
    ctx: CanvasRenderingContext2D,
    pts: Point[],
    style: StrokeStyle
  ) => {
    if (!pts.length) return;
    ctx.save();
    if (pts.length === 1) {
      const p = pts[0];
      applyStrokeStyle(ctx, style, p.p);
      ctx.beginPath();
      ctx.arc(p.x, p.y, style.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    applyStrokeStyle(ctx, style, pts[pts.length - 1]?.p);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const cx = (a.x + b.x) / 2;
      const cy = (a.y + b.y) / 2;
      ctx.quadraticCurveTo(a.x, a.y, cx, cy);
    }
    ctx.stroke();
    ctx.restore();
  };

  const clearScratch = () => {
    const ctx = scratchRef.current?.getContext("2d");
    if (ctx && scratchRef.current) {
      ctx.clearRect(0, 0, scratchRef.current.width, scratchRef.current.height);
    }
  };

  // Pointer handling
  useEffect(() => {
    const scratch = scratchRef.current!;
    const ctxCommitted = committedRef.current?.getContext("2d")!;
    const ctxScratch = scratch.getContext("2d")!;

    const onDown = (e: PointerEvent) => {
      if (!overlayActive) return;
      if (!(e.buttons === 1 || (e.pressure && e.pressure > 0))) return;
      pointerIdRef.current = e.pointerId;
      scratch.setPointerCapture(e.pointerId);
      e.preventDefault();
      setIsDrawing(true);
      pointsRef.current = [toLocal(e)];
      clearScratch();
      drawStroke(ctxScratch, pointsRef.current, strokeStyle);
    };

    const onMove = (e: PointerEvent) => {
      if (!isDrawing) return;
      if (pointerIdRef.current !== null && e.pointerId !== pointerIdRef.current)
        return;
      const next = toLocal(e);
      const pts = pointsRef.current;
      const last = pts[pts.length - 1];
      if (!last || distSq(last, next) >= minMoveSqRef.current) {
        pts.push(next);
        clearScratch();
        drawStroke(ctxScratch, pts, strokeStyle);
      }
    };

    const commit = () => {
      if (!isDrawing) return;
      drawStroke(ctxCommitted, pointsRef.current, strokeStyle);
      clearScratch();

      // forward to iframe as vector stroke
      if (iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          {
            type: "ADD_STROKE",
            points: pointsRef.current,
            style: strokeStyle,
          },
          "*"
        );
      }

      onCommitBitmap?.(committedRef.current!);
      pointsRef.current = [];
      setIsDrawing(false);
      pointerIdRef.current = null;
    };

    const onUp = (e: PointerEvent) => {
      if (pointerIdRef.current !== null && e.pointerId !== pointerIdRef.current)
        return;
      commit();
    };

    const onCancel = () => commit();

    scratch.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    scratch.style.touchAction = "none";
    return () => {
      scratch.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
    };
  }, [overlayActive, isDrawing, strokeStyle]);

  // Listen for activeTool from iframe → auto toggle overlay
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (!e.data) return;
      if (e.data.type === "ACTIVE_TOOL") {
        setOverlayActive(e.data.tool === "freedraw");
      }
    };
    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  return (
    <div
      ref={containerRef}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        ...(style || {}),
      }}
    >
      <iframe
        ref={iframeRef}
        src={src}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          border: "0",
          zIndex: 0,
        }}
      />
      <canvas
        ref={committedRef}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          zIndex: 1,
          pointerEvents: "none",
        }}
      />
      <canvas
        ref={scratchRef}
        style={{
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          zIndex: 2,
          pointerEvents: overlayActive ? "auto" : "none",
          cursor: overlayActive ? "crosshair" : "default",
        }}
      />
    </div>
  );
}

