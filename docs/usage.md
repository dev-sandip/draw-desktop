# Use Draw

Choose a folder on first launch. Draw autosaves each workspace as a `.tldraw.json` file in that folder. If access is lost, select the same folder again from the setup screen.

| Shortcut | Action |
| --- | --- |
| Ctrl/⌘+K | Open the command palette |
| Ctrl/⌘+S | Save an editable drawing under a chosen name |
| Ctrl/⌘+Shift+S | Choose PNG, SVG, or JSON export |

Use **Open file** to open Draw snapshots and standard `.tldr` drawings. Files outside the workspace folder are copied into a new workspace. Use **Insert image** or paste an image onto a focused canvas. Draw caches images under `draw-assets/`, or alongside drawing files when an older folder grant only covers direct children. Keep cached assets beside autosaved drawings when backing up the folder. Manual saves and JSON exports embed cached images.

## Canvas fonts

Open the command palette, choose **Show editor tools**, then select a text shape or another shape with a text label. The font picker includes these additional choices:

| Typeface | Best fit |
| --- | --- |
| Architects Daughter | Tidy, hand-lettered labels for flowcharts and architecture diagrams |
| Recursive Mono Casual | Fixed-width notes, code samples, and developer diagrams |
| Patrick Hand | Upright handwritten print for longer notes |

The dotted grid follows the canvas as you pan and zoom.

Draw checks GitHub for a newer desktop release at startup. If an update is available, choose **View downloads** to open the release page, then download and install the package for your OS.
