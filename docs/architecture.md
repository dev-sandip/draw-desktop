# Project structure

Draw packages a Vite and React frontend in a Tauri window. Excalidraw owns the drawing scene and editor tools.

| Module | Responsibility |
| --- | --- |
| `src/App.tsx` | Compose setup, canvas, file actions, and overlays |
| `src/canvas/` | Configure Excalidraw, render the grid, convert legacy drawings, and handle autosave, export, and image insertion |
| `src/workspaces/` | Restore the selected folder and manage workspace files |
| `src/commands/` | Define command palette entries, keyboard shortcuts, and text prompts |
| `src/storage.ts` | Read and write settings and workspace files through Tauri |
| `src-tauri/` | Register native plugins and configure capabilities, window settings, and packaging |

Opening a workspace mounts its editor and restores the saved snapshot. User document changes are debounced and written in order. Draw flushes pending work when the editor unmounts.

Tauri grants filesystem access through the directory picker. The filesystem plugin initializes before persisted scope so the app can restore those grants on restart. The settings store records the selected folder and active workspace separately from the filesystem grants.

Draw renders a blueprint grid with major and minor lines. It follows canvas panning and keeps its spacing fixed on screen as you zoom. Workspace files use Excalidraw's portable scene format with embedded image assets and an extra camera field for Draw. The frontend bundles the editor's drawing fonts for offline use.
