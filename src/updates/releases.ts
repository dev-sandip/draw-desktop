// SPDX-FileCopyrightText: 2026 dev-sandip
// SPDX-License-Identifier: MIT
//
// GitHub release lookup and version comparison for update checks

const repository = "dev-sandip/draw-desktop";
export const latestReleaseUrl = `https://github.com/${repository}/releases/latest`;

export async function findAvailableUpdate(currentVersion: string, signal: AbortSignal) {
  const response = await fetch(`https://api.github.com/repos/${repository}/releases/latest`, {
    signal,
  });
  if (!response.ok) return null;

  const release: { tag_name?: unknown } | null = await response.json();
  if (typeof release?.tag_name !== "string") return null;

  const latest = /^v(\d+)\.(\d+)\.(\d+)$/.exec(release.tag_name);
  const installed = /^(\d+)\.(\d+)\.(\d+)(?:[-+].+)?$/.exec(currentVersion);
  if (!latest || !installed) return null;

  // Compare version components numerically so a two-digit minor or patch sorts correctly
  for (let index = 1; index <= 3; index++) {
    const difference = Number(latest[index]) - Number(installed[index]);
    if (difference !== 0) return difference > 0 ? release.tag_name.slice(1) : null;
  }
  return null;
}
