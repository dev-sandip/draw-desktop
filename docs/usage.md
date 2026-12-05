# Use Draw

Choose a folder on first launch. Draw autosaves each workspace as a `.excalidraw` file in that folder. If access is lost, select the same folder again from the setup screen.

| Shortcut | Action |
| --- | --- |
| Ctrl/⌘+K | Open the command palette |
| Ctrl/⌘+S | Save an editable drawing under a chosen name |
| Ctrl/⌘+Shift+S | Choose PNG, SVG, or JSON export |

Use **Open file** to open an Excalidraw scene or an editable JSON export. Draw copies files from outside the workspace folder into a new workspace. Use **Insert image** or paste an image onto a focused canvas. Workspace files, manual saves, and JSON exports embed their images.

**Open file** also imports legacy Draw `.tldraw.json` snapshots and standard `.tldr` files into a separate workspace. Keep the original and its `draw-assets/` folder or adjacent `draw-asset-*` files together during import. The importer places multiple pages side by side. Styling, fonts, and tldraw-specific elements can change during conversion.

Draw places Excalidraw’s toolbar at the bottom of the desktop canvas. **Hide editor tools** hides the toolbar, top bar, and icon picker. Use Ctrl/⌘+K and choose **Show editor tools** to restore them. The native style controls, sidebar, menus, and keyboard shortcuts are available. Use Ctrl/⌘+Shift+P for Excalidraw’s command palette.

- **Diagram icons** opens a searchable picker with bundled architecture symbols and technology logos. Draw fetches Devicon and Lucide online when the picker opens. The bundled icons remain available offline. Select any available icon to add it as a scalable SVG image.
- **Library** opens Excalidraw’s library. Use the Draw command palette to import or export an `.excalidrawlib` file through a desktop dialog. The library is shared across workspaces.
- Select the text tool or a text element to choose **Architects Daughter**, **Recursive Mono Casual**, **Patrick Hand**, or **IBM Plex Mono** in the font picker. Draw bundles these fonts for offline use. Editable scenes opened in another Excalidraw host require the same font provider to render these typefaces. Draw’s PNG and SVG exports carry the rendered fonts.

Draw checks GitHub for a newer desktop release at startup. If an update is available, choose **View downloads** to open the release page, then download and install the package for your OS.
