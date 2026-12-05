# Release Draw on GitHub

[Build and release Draw](../.github/workflows/release.yml) runs when a version tag is pushed. It builds Linux x64 (`.deb`, `.rpm`, `.AppImage`), Arch Linux x86_64 (`.pkg.tar.zst`), Windows x64 (`.msi`, `.exe`), and a universal macOS `.dmg`. The release job waits for every build and checks that each installer is present.

## Configure repository secrets

In GitHub, open **Settings → Secrets and variables → Actions → New repository secret**.

| Secret | Purpose |
| --- | --- |
| `ACTION_TOKEN` | Token with write access to this repository's contents, used by the publish step |
| `VITE_TLDRAW_LICENSE_KEY` | tldraw license key for the desktop frontend build, when needed for the build's origin |

The workflow currently ships without Windows code signing or Apple Developer ID signing and notarization. Target systems may warn when opening the installers.

## Publish a version

1. Set the new version in `package.json`, `src-tauri/Cargo.toml`, and `src-tauri/tauri.conf.json`. Refresh any affected lockfiles.
2. Commit and push the version update. If the version and workflow are already on GitHub, use that commit.
3. Tag the commit and push the tag. For version `0.2.1`:

   ```sh
   git switch main
   git pull --ff-only origin main
   git tag -a v0.2.1 -m "Draw v0.2.1"
   git push origin v0.2.1
   ```

4. Follow the run in **Actions → Build and release Draw**. When it passes, check the installer assets under **Releases**.

The tag must match the version in `src-tauri/tauri.conf.json`. For a build without publishing, select **Run workflow** and choose a branch. The installers will be available under that run's **Artifacts**.

## Install on Arch Linux

Download the `draw-bin-…-x86_64.pkg.tar.zst` asset. From the download directory, pass the filename to pacman. For version `0.2.1`:

```sh
sudo pacman -U ./draw-bin-0.2.1-1-x86_64.pkg.tar.zst
```

The Linux job uses Tauri's pacman bundle and runs `makepkg` in the official Arch Linux container to produce the installable package.

## When publishing fails

- For a token error, check that `ACTION_TOKEN` has repository contents write access and is still valid.
- For a build or font download error, open the failing platform job and rerun failed jobs if the failure is transient.
- For a bad tag or source change, create a new version and matching tag. Re-running the publish step for an already published tag will fail because that GitHub Release already exists.
