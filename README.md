# Draw

Draw is a dark, keyboard-driven drawing canvas for Linux, Windows, and macOS. It uses Tauri and tldraw and keeps workspaces in a folder you choose.

[Try Draw on the web](https://draw.thesandip.dev) · [Download Draw Desktop](https://github.com/dev-sandip/draw-desktop/releases)

## Desktop downloads

| Platform | Installers |
| --- | --- |
| Linux x64 | `.deb` for Debian and Ubuntu, `.rpm` for RPM-based distributions, or `.AppImage` |
| Windows x64 | `.msi` or `.exe` installer |
| macOS (Apple Silicon and Intel) | Universal `.dmg` |

The release workflow does not configure Windows code signing or Apple Developer ID signing and notarization. Your OS may show a warning when you open the installer.

## Keyboard shortcuts

| Shortcut | Action |
| --- | --- |
| Ctrl/⌘+K | Open the command palette to manage workspaces, open a drawing, or insert an image |
| Ctrl/⌘+S | Save an editable drawing under a chosen filename |
| Ctrl/⌘+Shift+S | Choose PNG, SVG, or JSON export |

Choose a workspace folder the first time you launch Draw. Workspaces autosave as `.tldraw.json` files. Inserted and pasted images are cached alongside the workspaces. Manually saved drawings and JSON exports embed cached images so they can be moved separately.

## Local development

Install [Bun](https://bun.sh), [Rust](https://rustup.rs), and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS.

```sh
bun install --frozen-lockfile
bun run tauri dev
```

Run `bun run tauri build` to package the app for your current platform. Bundles are written under `src-tauri/target/release/bundle/` for a native, non-cross-compiled build.

## Cutting a release

1. Update the version in `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, and `package.json`. Refresh the lockfiles for any changes that affect them and commit the version update.
2. Add the repository Actions secret `ACTION_TOKEN` with write access to the repository contents so the workflow can publish the release.
3. If using a [tldraw license key](https://tldraw.dev/sdk-features/license-key), configure the repository Actions secret `VITE_TLDRAW_LICENSE_KEY` for the desktop build.
4. Push the commit, then push a matching tag. For version `0.1.0`, run:

   ```sh
   git tag v0.1.0
   git push origin v0.1.0
   ```

GitHub Actions builds the desktop installers with the [Tauri action](https://github.com/tauri-apps/tauri-action) and publishes one release after all three builds succeed. To build installers without publishing, run **Build and release Draw** manually on a branch and download the installers from that workflow run.

## Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md) for the local commit hook and pull request process.

Draw's original source code and documentation are available under the [MIT License](LICENSE). The [tldraw SDK](https://tldraw.dev/community/license) and other third-party components retain their own licenses.

Built by [@dev-sandip](https://github.com/dev-sandip).
