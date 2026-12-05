# Contributing to Draw

Open an issue for a bug or feature request. For changes, fork the repository, create a branch, and open a pull request against `main`. See the [README](README.md) for the development setup.

Enable the repository's pre-commit hook once per clone:

```sh
git config --local core.hooksPath .githooks
```

The hook checks staged changes for whitespace errors and local environment files. Run `bun run build` before opening a pull request. For desktop changes, also check the affected behavior with `bun run tauri dev` and mention the OS in your pull request.

Review `git diff --cached` before committing. Keep local settings, license keys, and credentials out of commits and issue attachments.

Keep discussions respectful, specific, and focused on the contribution.
