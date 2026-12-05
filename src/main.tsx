import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { UpdateNotice } from "./updates/UpdateNotice";

Object.assign(window, { EXCALIDRAW_ASSET_PATH: "./excalidraw-assets/" });

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
    <UpdateNotice />
  </React.StrictMode>,
);
