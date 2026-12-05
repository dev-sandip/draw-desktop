// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Searchable command palette with an export-only mode

import { useEffect, useRef, useState } from "react";
import { SECTIONS, type Command } from "./commands";

export type CommandMode = "all" | "export";

type CommandPaletteProps = {
  commandMode: CommandMode;
  commands: Command[];
  isFullscreen: boolean;
  closeCommandCenter: () => void;
};

export function CommandPalette({
  commandMode, commands, isFullscreen, closeCommandCenter,
}: CommandPaletteProps) {
  const [commandQuery, setCommandQuery] = useState("");
  const commandInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    commandInputRef.current?.focus();
  }, []);

  function run(command: Command) {
    // Dismiss the palette before a command can open another prompt or dialog
    closeCommandCenter();
    void command.action();
  }

  const search = commandQuery.toLowerCase().trim();
  const filteredCommands = commands.filter(
    (c) =>
      (commandMode !== "export" || c.section === "Export") &&
      (c.title.toLowerCase().includes(search) ||
        c.description.toLowerCase().includes(search) ||
        c.section.toLowerCase().includes(search)),
  );

  return (
    <div
      className="command-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeCommandCenter();
      }}
    >
      <section
        className="command-panel"
        role="dialog"
        aria-modal="true"
        aria-label={
          commandMode === "export" ? "Export drawing" : "Command center"
        }
      >
        <div className="command-search">
          <span className="search-icon">⌕</span>
          <input
            ref={commandInputRef}
            value={commandQuery}
            onChange={(event) => setCommandQuery(event.target.value)}
            placeholder={
              commandMode === "export"
                ? "Search export formats..."
                : "Search commands or workspaces..."
            }
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                const first = filteredCommands[0];
                if (first) run(first);
              }
            }}
          />
          <kbd>ESC</kbd>
        </div>

        <div className="command-results">
          {SECTIONS.map((section) => {
            const items = filteredCommands.filter(
              (c) => c.section === section,
            );
            if (!items.length) return null;

            return (
              <div className="command-section" key={section}>
                <div className="section-label">{section}</div>
                {items.map((command) => (
                  <button
                    className="command-item"
                    key={command.id}
                    onClick={() => run(command)}
                  >
                    <span className="command-item-copy">
                      <span className="command-title">{command.title}</span>
                      <span className="command-description">
                        {command.description}
                      </span>
                    </span>
                    <span className="command-arrow">↵</span>
                  </button>
                ))}
              </div>
            );
          })}

          {filteredCommands.length === 0 && (
            <div className="empty-results">No matching commands</div>
          )}
        </div>

        <footer className="command-footer">
          <span>
            <kbd>↵</kbd> Select
          </span>
          <span>
            <kbd>ESC</kbd> Close
          </span>
          <span>{isFullscreen ? "Fullscreen" : "Windowed"}</span>
        </footer>
      </section>
    </div>
  );
}
