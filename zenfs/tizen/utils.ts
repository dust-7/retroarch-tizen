import { Tizen } from './backend';
import { tizen } from './api';

export function getCoreURI(filename: string) {
  if (!Tizen.isAvailable()) return;

  const tizenPath = `wgt-private/retroarch/cores/${filename}`;

  if (!tizen.filesystem.pathExists(tizenPath)) return;
  if (!tizen.filesystem.isFile(tizenPath)) return;

  return tizen.filesystem.toURI(tizenPath);
}
