# Build and develop Draw

## Prerequisites

Install Bun, Rust stable, and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform. The GitHub workflow uses Bun 1.3.14 and Node.js 24.

- Linux needs a C toolchain and the WebKitGTK 4.1 development libraries. See the package list in the [release workflow](../.github/workflows/release.yml) for its Ubuntu runner.
- Windows needs the Visual Studio C++ build tools and Microsoft Edge WebView2.
- macOS needs the Xcode command-line tools.

## Run locally

```sh
bun install --frozen-lockfile
bun run tauri dev
```

Development and builds prepare the local font and icon assets. The Draw typefaces are bundled with their SIL Open Font License notices in [drawing-fonts](../src/assets/drawing-fonts). Diagram symbols come from [Lucide](https://lucide.dev/) and technology logos from the [Iconify SVG Logos set](https://icon-sets.iconify.design/logos/).

`bun run build` type-checks and builds the frontend into `dist/`. Use `bun run tauri dev` to test native file access, dialogs, clipboard behavior, and window commands.

## Package installers

Run these commands on the corresponding OS. Tauri prepares the local font files before building the desktop frontend.

| Platform | Command |
| --- | --- |
| Linux x64 or ARM64 (native) | `bun run tauri build --bundles deb,rpm,appimage` |
| Arch Linux x86_64 | `bun run tauri build --bundles pacman`, then run `makepkg` in the generated `pacman/` bundle directory |
| Windows x64 | `bun run tauri build --bundles msi,nsis` |
| Windows x86 (32-bit) | `bun run tauri build --target i686-pc-windows-msvc --bundles msi,nsis` |
| Windows ARM64 | `bun run tauri build --target aarch64-pc-windows-msvc --bundles nsis` |
| macOS (current architecture) | `bun run tauri build --bundles dmg` |
| macOS (Apple Silicon and Intel) | `bun run tauri build --target universal-apple-darwin --bundles dmg` |

For a universal macOS build, first run `rustup target add aarch64-apple-darwin x86_64-apple-darwin`.

On Windows, install the Rust target with `rustup target add` before cross-compiling. For ARM64, install the Visual Studio C++ ARM64 build tools as well.

Installers appear under `src-tauri/target/release/bundle/` by default and under `src-tauri/target/<target>/release/bundle/` when a target is specified.

On Arch Linux, install `base-devel` and the Tauri development prerequisites before building. Tauri generates a `PKGBUILD` and a payload archive in `src-tauri/target/release/bundle/pacman/`. Run `makepkg` there as a regular user to produce the `.pkg.tar.zst` installer.

## App icon

The [Draw icon source](../public/draw.svg) also serves as the web favicon. If the artwork changes, regenerate the desktop icons with `bun run tauri icon public/draw.svg`.
