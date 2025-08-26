// src/ScratchCanvasOverlay.tsx
import React, { useRef, useEffect, useState } from "react";

interface ScratchCanvasOverlayProps {
  width: number;
  height: number;
  onStrokeEnd?: (points: { x: number; y: number }[]) => void;
}

export default function ScratchCanvasOverlay({
  width,
  height,
  onStrokeEnd,
}: ScratchCanvasOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [drawing, setDrawing] = useState(false);
  const [points, setPoints] = useState<{ x: number; y: number }[]>([]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "black"; // change to current tool color
  }, [width, height]);

  const getPos = (e: PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    const pos = getPos(e.nativeEvent);
    setPoints([pos]);
    setDrawing(true);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!drawing) return;
    const ctx = canvasRef.current!.getContext("2d");
    if (!ctx) return;
    const pos = getPos(e.nativeEvent);
    const last = points[points.length - 1];
    ctx.beginPath();
    ctx.moveTo(last.x, last.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    setPoints([...points, pos]);
  };

  const handlePointerUp = () => {
    if (!drawing) return;
    setDrawing(false);
    if (onStrokeEnd) onStrokeEnd(points);
    // clear after commit
    const ctx = canvasRef.current!.getContext("2d");
    ctx?.clearRect(0, 0, width, height);
    setPoints([]);
  };

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width,
        height,
        pointerEvents: "auto", // captures input
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    />
  );
}

