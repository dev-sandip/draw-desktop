# Project structure

Draw packages a Vite and React frontend in a Tauri window. tldraw owns the drawing store and editor tools.

| Module | Responsibility |
| --- | --- |
| `src/App.tsx` | Compose setup, canvas, file actions, and overlays |
| `src/canvas/` | Configure tldraw, render the grid, load fonts, save snapshots, and export or insert files |
| `src/workspaces/` | Restore the selected folder and manage workspace files |
| `src/commands/` | Define command palette entries, keyboard shortcuts, and text prompts |
| `src/storage.ts` | Read and write settings, workspace snapshots, and cached assets through Tauri |
| `src-tauri/` | Register native plugins and configure capabilities, window settings, and packaging |

Opening a workspace mounts its editor and restores the saved snapshot. User document changes are debounced and written in order. Draw flushes pending work when the editor unmounts.

Tauri grants filesystem access through the directory picker. The filesystem plugin initializes before persisted scope so the app can restore those grants on restart. The settings store records the selected folder and active workspace separately from the filesystem grants.

Draw uses tldraw's default dotted grid. The font theme registers new style IDs while retaining tldraw's existing IDs so existing drawing text keeps its typeface. The desktop build downloads and bundles the extra fonts and their license notices.
