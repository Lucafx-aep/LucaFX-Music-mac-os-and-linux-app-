// Windows helper: put the icon and the app name into the packaged EXE.
//
// electron-builder can do this itself, but its unpack of the tools fails on a
// normal Windows account (the archive holds macOS symlinks). So the build runs
// with "signAndEditExecutable: false" and this script edits the EXE after it.

import { existsSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { prepare, rceditPath } from './prepare-win-codesign.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const projectRoot = join(here, '..');
const pkg = JSON.parse(readFileSync(join(projectRoot, 'package.json'), 'utf8'));

const appName = pkg.productName;
const exePath = join(projectRoot, 'dist', 'win-unpacked', `${appName}.exe`);
const iconPath = join(projectRoot, 'build', 'icon.png');

await prepare();
const rcedit = rceditPath();

if (rcedit == null) {
  console.warn('rcedit not found. The EXE keeps the default Electron icon.');
  process.exit(0);
}
if (!existsSync(exePath)) {
  console.error(`EXE not found: ${exePath}. Run electron-builder --win --dir first.`);
  process.exit(1);
}

const icoPath = join(projectRoot, 'build', 'icon.ico');

execFileSync(rcedit, [
  exePath,
  '--set-icon', existsSync(icoPath) ? icoPath : iconPath,
  '--set-version-string', 'ProductName', appName,
  '--set-version-string', 'FileDescription', appName,
  '--set-version-string', 'CompanyName', pkg.author?.name ?? 'LuciaFX',
  '--set-version-string', 'LegalCopyright', pkg.build?.copyright ?? '',
  '--set-file-version', pkg.version,
  '--set-product-version', pkg.version
], { stdio: 'inherit' });

console.log('Icon and version info set on', exePath);
