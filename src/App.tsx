// src/App.tsx
import { useRef, useEffect } from "react";
import "./App.css";
import Excalidraw, {
  ExcalidrawImperativeAPI,
  ExcalidrawElement,
} from "@excalidraw/excalidraw";

function App() {
  const apiRef = useRef<ExcalidrawImperativeAPI>(null);

  // Send active tool state to parent overlay
  useEffect(() => {
    if (!apiRef.current) return;

    apiRef.current.onChange = (_elements, appState) => {
      window.parent.postMessage(
        { type: "ACTIVE_TOOL", tool: appState.activeTool.type },
        "*"
      );
    };
  }, []);

  // Listen for strokes from parent overlay
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      if (e.data?.type === "ADD_STROKE") {
        const { points, style } = e.data;

        // Build a freeDraw element compatible with Excalidraw
        const newEl: ExcalidrawElement = {
          id: "stroke-" + Date.now(),
          type: "freedraw",
          version: 1,
          versionNonce: Math.floor(Math.random() * 2 ** 31),
          isDeleted: false,
          fillStyle: "hachure",
          strokeWidth: style.lineWidth || 2,
          strokeStyle: "solid",
          strokeColor: "#000000",
          backgroundColor: "transparent",
          roughness: 0,
          opacity: 100,
          points: points.map((p: any) => [p.x, p.y]),
          seed: Math.floor(Math.random() * 100000),
          groupIds: [],
          frameId: null,
          roundness: null,
          boundElements: null,
          updated: Date.now(),
        } as any;

        const current = apiRef.current?.getSceneElements() || [];
        apiRef.current?.updateScene({
          elements: [...current, newEl],
        });
      }
    };

    window.addEventListener("message", handler);
    return () => window.removeEventListener("message", handler);
  }, []);

  return (
    <div style={{ height: "100vh", width: "100vw" }}>
      <Excalidraw ref={apiRef} />
    </div>
  );
}

export default App;

