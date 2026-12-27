// Windows helper: extract the "winCodeSign" tools (rcedit) to a fixed folder.
//
// electron-builder normally asks app-builder to unpack this archive, but the
// archive holds macOS symlinks. Windows cannot make symlinks without admin
// rights, so that unpack fails and the build stops. Here we unpack only the
// Windows part one time and keep it in the electron-builder cache.

import { existsSync, readdirSync, mkdirSync, cpSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(here, '..');

const cacheRoot =
  process.env.ELECTRON_BUILDER_CACHE ||
  join(process.env.LOCALAPPDATA || join(process.env.HOME || '.', '.cache'), 'electron-builder', 'Cache');

const signCacheDir = join(cacheRoot, 'winCodeSign');
const targetDir = join(signCacheDir, 'winCodeSign-2.6.0-prepped');

export function rceditPath() {
  const exe = join(targetDir, 'rcedit-x64.exe');
  return existsSync(exe) ? exe : null;
}

function findArchive() {
  if (!existsSync(signCacheDir)) return null;
  const files = readdirSync(signCacheDir).filter((f) => f.endsWith('.7z'));
  return files.length === 0 ? null : join(signCacheDir, files[0]);
}

function findExtracted() {
  if (!existsSync(signCacheDir)) return null;
  for (const name of readdirSync(signCacheDir)) {
    const dir = join(signCacheDir, name);
    if (name === 'winCodeSign-2.6.0-prepped') continue;
    if (existsSync(join(dir, 'rcedit-x64.exe'))) return dir;
  }
  return null;
}

async function downloadArchive() {
  const url =
    (process.env.ELECTRON_BUILDER_BINARIES_MIRROR ||
      'https://github.com/electron-userland/electron-builder-binaries/releases/download/') +
    'winCodeSign-2.6.0/winCodeSign-2.6.0.7z';
  mkdirSync(signCacheDir, { recursive: true });
  const target = join(signCacheDir, 'winCodeSign-2.6.0.7z');
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Download failed (${res.status}): ${url}`);
  writeFileSync(target, Buffer.from(await res.arrayBuffer()));
  return target;
}

export async function prepare() {
  if (rceditPath() != null) return;

  if (findArchive() == null) {
    try {
      await downloadArchive();
    } catch (error) {
      console.error('Could not download winCodeSign:', error.message);
    }
  }

  const archive = findArchive();
  if (archive) {
    const sevenZip = join(projectRoot, 'node_modules', '7zip-bin', 'win', 'x64', '7za.exe');
    mkdirSync(targetDir, { recursive: true });
    try {
      execFileSync(sevenZip, ['x', '-bd', '-y', '-xr!darwin', archive, `-o${targetDir}`], {
        stdio: 'ignore'
      });
    } catch {
      // 7za can return an error code and still write every file we need.
    }
  }

  if (rceditPath() != null) return;

  const extracted = findExtracted();
  if (extracted) {
    cpSync(extracted, targetDir, {
      recursive: true,
      filter: (src) => !src.split(/[\\/]/).includes('darwin')
    });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  await prepare();
  console.log(rceditPath() ? `rcedit ready: ${rceditPath()}` : 'rcedit NOT ready');
}
