// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// Single-field prompt for commands that need text input

import { useEffect, useRef } from "react";

type TextPromptProps = {
  textPrompt: { title: string; value: string };
  finishPrompt: (result: string | null) => void;
};

export function TextPrompt({ textPrompt, finishPrompt }: TextPromptProps) {
  const promptInputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    // Select the existing workspace name so typing replaces it immediately
    promptInputRef.current?.select();
  }, []);

  return (
    <div
      className="command-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) finishPrompt(null);
      }}
    >
      <section
        className="command-panel prompt-panel"
        role="dialog"
        aria-modal="true"
      >
        <div className="prompt-title">{textPrompt.title}</div>
        <input
          ref={promptInputRef}
          className="prompt-input"
          defaultValue={textPrompt.value}
          autoFocus
          onKeyDown={(event) => {
            if (event.key === "Enter")
              finishPrompt(event.currentTarget.value);
            if (event.key === "Escape") finishPrompt(null);
          }}
        />
      </section>
    </div>
  );
}
