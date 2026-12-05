// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Folder selection screen shown when Draw needs workspace access

type WorkspaceSetupProps = {
  /** Previously selected folder shown when access needs to be restored */
  lastFolder: string | null;
  chooseFolder: () => Promise<void>;
};

export function WorkspaceSetup({ lastFolder, chooseFolder }: WorkspaceSetupProps) {
  return (
    <main className="canvas-shell">
      <section className="setup">
        <h1>Where should your canvases live?</h1>
        <p>
          Each workspace is saved as a file in the folder you choose. You can
          change this later from the command center (Ctrl/⌘ + K).
        </p>

        <div className="setup-path">
          {lastFolder ? (
            <>
              <span className="setup-path-label">Last used</span>
              <code>{lastFolder}</code>
            </>
          ) : (
            <code>No folder selected</code>
          )}
        </div>

        {lastFolder && (
          <p className="setup-warning">
            Choose your previous folder again to restore access, or select a new folder.
          </p>
        )}

        <button className="setup-button" onClick={() => void chooseFolder()}>
          Choose folder…
        </button>
      </section>
    </main>
  );
}

