import { defaultContext, fs, resolveMountConfig } from '@zenfs/core';
import { readFile } from '@zenfs/core/promises';
import { Zip } from '@zenfs/archives';

const retroarchRoot = '/home/web_user/retroarch';
const assets = ['assets', 'cheats', 'shaders_glsl'];
const zipSizes = new Map();

export async function mount() {
  await Promise.all(assets.map(async (asset) => {
    let mountPoint: string;

    if (asset === 'shaders_glsl') mountPoint = `${retroarchRoot}/bundle/shaders/${asset}`;
    else if (asset === 'cheats') mountPoint = `${retroarchRoot}/userdata/${asset}`;
    else mountPoint = `${retroarchRoot}/bundle/${asset}`;

    const zipPath = `${mountPoint}/.${asset}.zip`;
    if (!fs.existsSync(zipPath)) return;

    const stat = fs.statSync(zipPath);
    if (zipSizes.get(asset) === stat.size) return; // already mounted

    zipSizes.set(asset, stat.size);

    console.log(`[FS] Mounting ${asset}...`);

    if (defaultContext.mounts.has(mountPoint)) fs.umountSync(mountPoint);

    const zipData = await readFile(zipPath);
    const zipfs = await resolveMountConfig({ backend: Zip, data: zipData });
    fs.mount(mountPoint, zipfs);

    console.log(`[FS] Mounted ${asset}`);
  }));
}
