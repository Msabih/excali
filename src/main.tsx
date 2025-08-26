// src/main.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import ExcalidrawPage from "./excalidraw/ExcalidrawPage";
import OverlayDemo from "./overlay/OverlayDemo";

const router = createBrowserRouter([
  { path: "/", element: <OverlayDemo /> },
  { path: "/excalidraw", element: <ExcalidrawPage /> },
]);

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
);

