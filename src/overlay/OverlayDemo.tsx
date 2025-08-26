// src/overlay/OverlayDemo.tsx
import React from "react";
import ExcalidrawScratchIframe from "./ExcalidrawScratchIframe";

export default function OverlayDemo() {
  return (
    <div style={{ position: "relative", width: "100vw", height: "100vh" }}>
      <ExcalidrawScratchIframe
        src="/excalidraw"
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
}

