import { mkdir } from "node:fs/promises";
import sources from "../src/canvas/fontSources.json";

const fontDir = new URL("../src/assets/bundled-fonts/", import.meta.url);
const licenseDir = new URL("../public/font-licenses/", import.meta.url);

async function download(url: string, destination: URL, isValid: (bytes: Uint8Array) => boolean) {
  const target = Bun.file(destination);
  if (await target.exists() && isValid(new Uint8Array(await target.arrayBuffer()))) return;

  const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
  if (!response.ok) throw new Error(`${response.status} while downloading ${url}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  if (!isValid(bytes)) throw new Error(`Unexpected file content from ${url}`);

  await Bun.write(target, bytes);
}

function isTrueType(bytes: Uint8Array) {
  return bytes.length > 1024 && bytes[0] === 0 && bytes[1] === 1 && bytes[2] === 0 && bytes[3] === 0;
}

function isFontLicense(bytes: Uint8Array) {
  return new TextDecoder().decode(bytes).includes("SIL OPEN FONT LICENSE");
}

try {
  await Promise.all([mkdir(fontDir, { recursive: true }), mkdir(licenseDir, { recursive: true })]);
  await Promise.all(Object.entries(sources).map(async ([id, { font, license }]) => {
    await download(license, new URL(`${id}-OFL.txt`, licenseDir), isFontLicense);
    await download(font, new URL(`${id}.ttf`, fontDir), isTrueType);
  }));
  console.log("Draw fonts and license notices are ready to bundle.");
} catch (error) {
  console.error("Could not prepare the bundled Draw fonts:", error);
  process.exitCode = 1;
}
