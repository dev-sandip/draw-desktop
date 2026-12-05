# Changelog

## 0.3.3

- Added Linux ARM64, Windows x86, and Windows ARM64 installers and portable downloads.

## 0.3.2

- Fixed universal macOS packaging so the portable ZIP can be created alongside the DMG.
- Added IBM Plex Mono to the drawing fonts and synced the top bar with the editor theme.
- Added a monochrome blueprint grid with fixed spacing across zoom levels and theme-aware default strokes.

## 0.3.0

### Added

- Added a searchable diagram icon picker with bundled architecture and cloud icons, plus online Devicon and Lucide catalogs. Offline mode retains the bundled icons.
- Added persistent Excalidraw libraries with desktop import and export for `.excalidrawlib` files.
- Added installer-free release downloads for Linux x64, Windows x64, and universal macOS.

### Changed

- Replaced the tldraw editor with Excalidraw and moved its toolbar into Draw’s bottom dock. Hiding editor tools also hides the top bar and icon picker.
- Workspaces now autosave as `.excalidraw` files with embedded images and preserved viewport settings. Existing tldraw drawings can be imported into separate workspaces.
- Restored Architects Daughter, Recursive Mono Casual, and Patrick Hand as bundled canvas fonts.

### Removed

- Removed the tldraw editor runtime and the unused direct Rust serialization dependencies. The tldraw schema library remains available for legacy imports.

## 0.2.2

### Added

- Added a startup notice that directs users on older versions to the latest desktop installers.

### Changed

- Matched the desktop UI to the web app with bundled regular and semibold CaskaydiaCove Nerd Font Propo. Canvas fonts stay unchanged.

## 0.2.1

### Changed

- Limited tagged releases to desktop installers for Linux (including Arch), Windows, and macOS.

### Removed

- Removed Android builds, APK publishing, and Android-specific app configuration.

## 0.2.0

### Added

- Added Architects Daughter, Recursive Mono Casual, and Patrick Hand to the tldraw font picker. Desktop builds bundle the fonts and their license notices.
- Added an x86_64 Arch Linux `.pkg.tar.zst` installer to the release workflow.
- Added guides for building, releasing, and using Draw, and reused the Draw icon in the browser tab and README.

### Changed

- Split the React app into canvas, workspace, and command modules. Autosave writes snapshots in order when switching workspaces.
- Split the Vite vendor bundle into smaller files so JavaScript chunks stay below Vite's default size warning threshold.

## 0.1.0

- Initial desktop release with persistent workspaces, a command palette, image insertion, and PNG, SVG, and JSON export.
