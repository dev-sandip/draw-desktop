# Release Draw on GitHub

[Build and release Draw](../.github/workflows/release.yml) runs when a version tag is pushed. The release job waits for all platform builds, verifies the installers and portable files, and publishes the matching section of [CHANGELOG.md](../CHANGELOG.md) as the release notes.

| Platform | Installers | Portable download |
| --- | --- | --- |
| Linux x64 | `.deb`, `.rpm`, `.AppImage` | `draw-linux-x64-portable.tar.gz` |
| Linux ARM64 | `.deb`, `.rpm`, `.AppImage` | `draw-linux-arm64-portable.tar.gz` |
| Arch Linux x64 | `.pkg.tar.zst` | Use the Linux x64 portable download |
| Windows x64 | `.msi`, setup `.exe` | `draw-windows-x64-portable.exe` |
| Windows x86 (32-bit) | `.msi`, setup `.exe` | `draw-windows-x86-portable.exe` |
| Windows ARM64 | setup `.exe` | `draw-windows-arm64-portable.exe` |
| macOS Universal | `.dmg` | `draw-macos-universal-portable.zip` |

Extract the Linux archive and run `draw-desktop`. The raw executable uses your system’s WebKitGTK 4.1 libraries. On Windows, run the portable executable with Microsoft Edge WebView2 installed. On macOS, unzip the archive and open `Draw.app`.

## Release permissions

The release job uses GitHub Actions’ built-in token with repository contents write access. If the repository has an `ACTION_TOKEN` secret, the job uses that token.

The workflow currently ships without Windows code signing or Apple Developer ID signing and notarization. Target systems may warn when opening the installers.

## Publish a version

1. Set the new version in `package.json`, `src-tauri/Cargo.toml`, and `src-tauri/tauri.conf.json`. Update `src-tauri/Cargo.lock` and add the matching heading to `CHANGELOG.md`.
2. Commit and push the version update. If the version and workflow are already on GitHub, use that commit.
3. Tag the commit and push the tag. For version `0.3.0`:

   ```sh
   git switch main
   git pull --ff-only origin main
   git tag -a v0.3.0 -m "Draw v0.3.0"
   git push origin v0.3.0
   ```

4. Follow the run in **Actions → Build and release Draw**. When it passes, check the installer and portable assets under **Releases**.

The tag must match the version in `src-tauri/tauri.conf.json`. For a build without publishing, select **Run workflow** and choose a branch. All packages will be available under that run's **Artifacts**.

## Install on Arch Linux

Download the `draw-bin-…-x86_64.pkg.tar.zst` asset. From the download directory, pass the filename to pacman. For version `0.3.0`:

```sh
sudo pacman -U ./draw-bin-0.3.0-1-x86_64.pkg.tar.zst
```

The Linux job uses Tauri's pacman bundle and runs `makepkg` in the official Arch Linux container to produce the installable package.

## When publishing fails

- For a token error, check repository write permissions for the workflow and the validity of `ACTION_TOKEN` if configured.
- For a build error, open the failing platform job and rerun failed jobs if the failure is transient.
- For a bad tag or source change, create a new version and matching tag. Re-running the publish step for an already published tag will fail because that GitHub Release already exists.
