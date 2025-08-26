/* src/excalidraw/ExcalidrawPage.tsx */
import { Excalidraw } from "@excalidraw/excalidraw";
import "@excalidraw/excalidraw/index.css";
import React, { useEffect, useRef } from "react";

export default function ExcalidrawPage() {
  // OPTIONAL: API reference if you want to programmatically add elements later
  // via messages from the parent. Keeping it simple for now.
  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const data = e.data;
      if (!data || typeof data !== "object") return;
      if (data.type === "PING") {
        window.parent?.postMessage({ type: "PONG" }, "*");
      }
      // If you want vector history in Excalidraw (undo/redo),
      // handle {type:"ADD_STROKE", points, style} here and
      // convert to an Excalidraw free-draw element via the API.
      // (Left out to keep the first run dead-simple.)
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <div style={{ width: "100%", height: "100%", position: "absolute", inset: 0 }}>
      <Excalidraw />
    </div>
  );
}

