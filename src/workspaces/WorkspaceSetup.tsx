import { isAndroid } from "../platform";

type WorkspaceSetupProps = {
  lastFolder: string | null;
  chooseFolder: () => Promise<void>;
};

export function WorkspaceSetup({ lastFolder, chooseFolder }: WorkspaceSetupProps) {
  return (
    <main className="canvas-shell">
      <section className="setup">
        <h1>{isAndroid ? "Draw" : "Where should your canvases live?"}</h1>
        <p>
          {isAndroid
            ? "Draw saves your workspaces in this app's private storage."
            : "Each workspace is saved as a file in the folder you choose. You can change this later from the command center (Ctrl/⌘ + K)."}
        </p>

        {!isAndroid && (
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
        )}

        {!isAndroid && lastFolder && (
          <p className="setup-warning">
            Choose your previous folder again to restore access, or select a new folder.
          </p>
        )}

        <button className="setup-button" onClick={() => void chooseFolder()}>
          {isAndroid ? "Start drawing" : "Choose folder…"}
        </button>
      </section>
    </main>
  );
}

