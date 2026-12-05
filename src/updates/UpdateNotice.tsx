// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Desktop update notice and release download link

import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { isTauri } from "@tauri-apps/api/core";
import { openUrl } from "@tauri-apps/plugin-opener";
import { findAvailableUpdate, latestReleaseUrl } from "./releases";

type Update = { installed: string; available: string };

export function UpdateNotice() {
  const [update, setUpdate] = useState<Update | null>(null);
  const [openFailed, setOpenFailed] = useState(false);

  useEffect(() => {
    if (!isTauri()) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 8000);

    async function check() {
      try {
        const installed = await getVersion();
        if (controller.signal.aborted) return;

        const available = await findAvailableUpdate(installed, controller.signal);
        if (available && !controller.signal.aborted) setUpdate({ installed, available });
      } catch {
        // Keep startup quiet when an update check cannot reach GitHub
      } finally {
        window.clearTimeout(timeout);
      }
    }

    void check();
    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, []);

  if (!update) return null;

  async function openDownloads() {
    try {
      await openUrl(latestReleaseUrl);
      setOpenFailed(false);
    } catch {
      setOpenFailed(true);
    }
  }

  return (
    <aside className="update-notice" aria-label="Draw update">
      <div role="status">
        <strong>Draw {update.available} is available</strong>
        <p>You’re using {update.installed}. Download and install the latest version for your OS.</p>
        {openFailed && <p>Couldn’t open your browser. Visit {latestReleaseUrl} to download Draw.</p>}
      </div>
      <div className="update-actions">
        <button type="button" onClick={() => void openDownloads()}>View downloads</button>
        <button type="button" onClick={() => setUpdate(null)}>Later</button>
      </div>
    </aside>
  );
}
