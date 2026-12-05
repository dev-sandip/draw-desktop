# Draw

<img src="public/draw.svg" alt="Draw app icon" width="88" height="88" />

Draw is a dark, keyboard-driven drawing canvas for Linux, Windows, and macOS. It uses Tauri and Excalidraw.

🌐 [Try Draw on the web](https://draw.thesandip.dev) · ⬇️ [Download Draw](https://github.com/dev-sandip/draw-desktop/releases)

## Downloads

| Platform | Installers | Portable download |
| --- | --- | --- |
| 🐧 Linux x64 | `.deb`, `.rpm`, `.AppImage` | `draw-linux-x64-portable.tar.gz` |
| Linux ARM64 | `.deb`, `.rpm`, `.AppImage` | `draw-linux-arm64-portable.tar.gz` |
| 🐧 Arch Linux x86_64 | `.pkg.tar.zst` | Linux x64 portable archive |
| 🪟 Windows x64 | `.msi`, setup `.exe` | `draw-windows-x64-portable.exe` |
| Windows x86 (32-bit) | `.msi`, setup `.exe` | `draw-windows-x86-portable.exe` |
| Windows ARM64 | setup `.exe` | `draw-windows-arm64-portable.exe` |
| 🍎 macOS (Apple Silicon and Intel) | Universal `.dmg` | `draw-macos-universal-portable.zip` |

The release workflow does not configure Windows code signing or Apple Developer ID signing and notarization. Your OS may show a warning when you open the installer.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Ctrl/⌘+K | Open the command palette to manage workspaces, open a drawing, or insert an image |
| Ctrl/⌘+S | Save an editable drawing under a chosen filename |
| Ctrl/⌘+Shift+S | Choose PNG, SVG, or JSON export |

Choose a workspace folder the first time you launch Draw. Workspaces autosave as `.excalidraw` files with embedded images. Use **Open file** to import an existing Excalidraw or tldraw drawing.

## Documentation

- [Build and run Draw](docs/build.md)
- [Publish a GitHub release](docs/release.md)
- [Use workspaces, shortcuts, and canvas fonts](docs/usage.md)
- [Project structure](docs/architecture.md)
- [Changelog](CHANGELOG.md)

## Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md) for the local commit hook and pull request process.

Draw's original source code and documentation are available under the [MIT License](LICENSE). The [Excalidraw editor](https://github.com/excalidraw/excalidraw) and other third-party components retain their own licenses.

Built by [@dev-sandip](https://github.com/dev-sandip).
