# Changelog

## 0.2.0

### Added

- Added Architects Daughter, Recursive Mono Casual, and Patrick Hand to the tldraw font picker. Desktop builds bundle the fonts and their license notices.
- Added an ARM64 Android test APK with a touch command palette and private workspace storage. Tagged builds publish the APK to GitHub Releases and GitHub Packages.
- Added an x86_64 Arch Linux `.pkg.tar.zst` installer to the release workflow.
- Added guides for building, releasing, and using Draw, and reused the Draw icon in the browser tab and README.

### Changed

- Split the React app into canvas, workspace, and command modules. Autosave writes snapshots in order when switching workspaces.
- Split the Vite vendor bundle into smaller files so JavaScript chunks stay below Vite's default size warning threshold.

## 0.1.0

- Initial desktop release with persistent workspaces, a command palette, image insertion, and PNG, SVG, and JSON export.
