# Draw

<img src="public/draw.svg" alt="Draw app icon" width="88" height="88" />

Draw is a dark, keyboard-driven drawing canvas for Linux, Windows, and macOS, with an Android test build. It uses Tauri and tldraw.

🌐 [Try Draw on the web](https://draw.thesandip.dev) · ⬇️ [Download Draw](https://github.com/dev-sandip/draw-desktop/releases) · 📦 [Android package](https://github.com/users/dev-sandip/packages/container/package/draw-desktop-android)

## Downloads

| Platform | Installers |
| --- | --- |
| 🐧 Linux x64 | `.deb` for Debian and Ubuntu, `.rpm` for RPM-based distributions, or `.AppImage` |
| 🐧 Arch Linux x86_64 | `.pkg.tar.zst` for pacman |
| 🪟 Windows x64 | `.msi` or `.exe` installer |
| 🍎 macOS (Apple Silicon and Intel) | Universal `.dmg` |
| 🤖 Android ARM64 | Debug-signed test `.apk` in Releases and GitHub Packages |

The release workflow does not configure Windows code signing or Apple Developer ID signing and notarization. Your OS may show a warning when you open the installer.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Ctrl/⌘+K | Open the command palette to manage workspaces, open a drawing, or insert an image |
| Ctrl/⌘+S | Save an editable drawing under a chosen filename |
| Ctrl/⌘+Shift+S | Choose PNG, SVG, or JSON export |

On desktop, choose a workspace folder the first time you launch Draw. On Android, tap **Commands** to use the palette. Workspaces autosave as `.tldraw.json` files, and Draw caches inserted and pasted images alongside them. Manually saved drawings and JSON exports embed cached images so they can be moved separately.

## Documentation

- [Build and run Draw](docs/build.md)
- [Publish a GitHub release](docs/release.md)
- [Use workspaces, shortcuts, and canvas fonts](docs/usage.md)
- [Project structure](docs/architecture.md)
- [Changelog](CHANGELOG.md)

## Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md) for the local commit hook and pull request process.

Draw's original source code and documentation are available under the [MIT License](LICENSE). The [tldraw SDK](https://tldraw.dev/community/license) and other third-party components retain their own licenses.

Built by [@dev-sandip](https://github.com/dev-sandip).
