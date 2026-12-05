# Build and develop Draw

## Prerequisites

Install Bun, Rust stable, and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your platform. The GitHub workflow uses Bun 1.3.14 and Node.js 24.

- Linux needs a C toolchain and the WebKitGTK 4.1 development libraries. See the package list in the [release workflow](../.github/workflows/release.yml) for its Ubuntu runner.
- Windows needs the Visual Studio C++ build tools and Microsoft Edge WebView2.
- macOS needs the Xcode command-line tools.

## Run locally

```sh
bun install --frozen-lockfile
bun run fonts:bundle
bun run tauri dev
```

The font command downloads the three optional canvas typefaces and their SIL Open Font License notices from the [upstream sources](../src/canvas/fontSources.json). You can reuse the downloads on subsequent builds. During development, Draw can also load those fonts directly from the upstream URLs when the local files are absent. The default tldraw typefaces remain available.

`bun run build` type-checks and builds the frontend into `dist/`. Use `bun run tauri dev` to test native file access, dialogs, clipboard behavior, and window commands.

## Package installers

Run these commands on the corresponding OS. Tauri prepares the local font files before building the desktop frontend.

| Platform | Command |
| --- | --- |
| Linux | `bun run tauri build --bundles deb,rpm,appimage` |
| Arch Linux x86_64 | `bun run tauri build --bundles pacman`, then run `makepkg` in the generated `pacman/` bundle directory |
| Windows | `bun run tauri build --bundles msi,nsis` |
| macOS (current architecture) | `bun run tauri build --bundles dmg` |
| macOS (Apple Silicon and Intel) | `bun run tauri build --target universal-apple-darwin --bundles dmg` |

For a universal macOS build, first run `rustup target add aarch64-apple-darwin x86_64-apple-darwin`.

Native installers appear under `src-tauri/target/release/bundle/`. The universal macOS build uses `src-tauri/target/universal-apple-darwin/release/bundle/`.

On Arch Linux, install `base-devel` and the Tauri development prerequisites before building. Tauri generates a `PKGBUILD` and a payload archive in `src-tauri/target/release/bundle/pacman/`. Run `makepkg` there as a regular user to produce the `.pkg.tar.zst` installer.

## Build the Android test APK

Install the [Tauri Android prerequisites](https://v2.tauri.app/start/prerequisites/#android), including Java, Android SDK Platform 37, Build Tools 36.0.0, and NDK 28.2.13676358. Set `ANDROID_HOME` and `NDK_HOME` to their SDK and NDK directories.

```sh
rustup target add aarch64-linux-android
bun run tauri android init --ci --skip-targets-install
bun run tauri android build --ci --apk --debug --split-per-abi --target aarch64
```

The APK is under `src-tauri/gen/android/app/build/outputs/apk/`. The release job regenerates the Android project and applies the Draw launcher icon before building.

## App icon

The [Draw icon source](../public/draw.svg) also serves as the web favicon. If the artwork changes, regenerate the desktop icons with `bun run tauri icon public/draw.svg`.

When using a tldraw license key for a local build, put `VITE_TLDRAW_LICENSE_KEY=your-key` in the root `.env` file. See [tldraw's license documentation](https://tldraw.dev/sdk-features/license-key) for host coverage and production requirements.
