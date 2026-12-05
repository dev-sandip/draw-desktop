// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// React entry point for the Draw application and update notice

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import { UpdateNotice } from "./updates/UpdateNotice";

// Point Excalidraw at packaged assets so its default fonts are available offline
Object.assign(window, { EXCALIDRAW_ASSET_PATH: "./excalidraw-assets/" });

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
    <UpdateNotice />
  </React.StrictMode>,
);
