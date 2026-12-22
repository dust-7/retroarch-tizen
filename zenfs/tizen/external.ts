import { fs, resolveMountConfig } from '@zenfs/core';
import { cp, exists, mkdir, readdir, rm, rmdir, stat } from '@zenfs/core/promises';
import { Tizen } from './backend';
import { FileSystemStorage, tizen } from './api';

declare const app: {
  getModule(): {
    _cmd_reload_config(): void;
    retroArchSend(msg: string): void;
  } | undefined;
}

let hasSyncedRetroarchDir = false;
let hasModifiedCfg = false;

async function syncDir(sourceRoot: string, destRoot: string, relPath: string = '') {
  let destEntries: string[] = await readdir(`${destRoot}${relPath}`);
  const sourceEntries = await readdir(`${sourceRoot}${relPath}`);

  for (const destEntry of destEntries) {
    if (!sourceEntries.includes(destEntry)) {
      await rm(`${destRoot}${relPath}/${destEntry}`, { recursive: true });

      continue;
    }

    const destInode = await stat(`${destRoot}${relPath}/${destEntry}`);
    const sourceInode = await stat(`${sourceRoot}${relPath}/${destEntry}`);

    if (destInode.isDirectory() !== sourceInode.isDirectory() || destInode.size !== sourceInode.size) {
      await rm(`${destRoot}${relPath}/${destEntry}`, { recursive: true });

      continue;
    }

    if (destInode.isDirectory()) await syncDir(sourceRoot, destRoot, `${relPath}/${destEntry}`);
  }

  // refresh list
  destEntries = await readdir(`${destRoot}${relPath}`);

  for (const sourceEntry of sourceEntries) {
    if (!destEntries.includes(sourceEntry)) {
      await cp(`${sourceRoot}${relPath}/${sourceEntry}`, `${destRoot}${relPath}/${sourceEntry}`, { recursive: true });
    }
  }
}

async function exportUserdata(externalRetroarch: string) {
  const destRoot = `${externalRetroarch}/export`;

  // only export if dir is empty
  try {
    const entries = await readdir(destRoot);
    if (entries.length > 0) return;
  } catch {
    // path does not exist or is not a dir
    return;
  }

  console.log('[FS] Exporting userdata...');

  const sourceRoot = '/home/web_user/retroarch/userdata';
  const dirs = ['config', 'logs', 'playlists', 'saves', 'screenshots', 'states'];

  for (const dir of dirs) {
    await cp(`${sourceRoot}/${dir}`, `${destRoot}/${dir}`, { recursive: true });
  }

  await cp(`${sourceRoot}/retroarch.cfg`, `${destRoot}/retroarch.cfg`);

  console.log('[FS] Exported userdata');
}

async function syncUserdata(externalRetroarch: string) {
  const destUserdata = '/home/web_user/retroarch/userdata';
  const dirs = ['cheats', 'config', 'content', 'downloads', 'logs', 'playlists', 'saves', 'screenshots', 'states', 'system', 'thumbnails'];

  for (const dir of dirs) {
    const sourceDirStat = await stat(`${externalRetroarch}/${dir}`, { throwIfNoEntry: false });
    if (!sourceDirStat?.isDirectory()) continue;

    try {
      await syncDir(`${externalRetroarch}/${dir}`, `${destUserdata}/${dir}`);
      console.log(`[FS] Synced /${dir}`);
    } catch (error) {
      console.log(`[FS] Failed to sync /${dir}`);
    }
  }

  const sourceCfgStat = await stat(`${externalRetroarch}/retroarch.cfg`, { throwIfNoEntry: false });
  if (sourceCfgStat) {
    const destCfgStat = await stat(`${destUserdata}/retroarch.cfg`, { throwIfNoEntry: false });
    if (destCfgStat?.size !== sourceCfgStat.size) {
      await cp(`${externalRetroarch}/retroarch.cfg`, `${destUserdata}/retroarch.cfg`);
      hasModifiedCfg = true;
      console.log('[FS] Synced /retroarch.cfg');
    }
  }
}

async function processRetroarchDir(storageLabel: string, isSyncOnce: boolean = false): Promise<boolean> {
  const tempPath = `/tmp/${storageLabel}`;
  if (await exists(tempPath)) return false;

  await mkdir(tempPath, { recursive: true });
  const tempFS = await resolveMountConfig({ backend: Tizen, root: storageLabel });
  fs.mount(tempPath, tempFS);

  const retroarchStat = await stat(`${tempPath}/retroarch`, { throwIfNoEntry: false });
  if (!retroarchStat?.isDirectory()) return false;

  // when processing list of storages, ignore subsequent storages with retroarch dirs
  if (isSyncOnce && hasSyncedRetroarchDir) return true;

  hasSyncedRetroarchDir = true;
  hasModifiedCfg = false;

  console.log('[FS] Retroarch dir found in external storage. Processing...');
  app.getModule()?.retroArchSend('SHOW_MSG Retroarch dir found in external storage. Processing...');
  // wait for message to appear; subsequent tasks may block UI
  await new Promise((resolve) => setTimeout(resolve, 300));

  await exportUserdata(`${tempPath}/retroarch`);
  await syncUserdata(`${tempPath}/retroarch`);

  await fs.umount(tempPath);
  await rmdir(tempPath);

  // cmd_reload_config() is called after fs.umount() as it triggers writeHandle.sync(), ensuring cfg has been written
  if (hasModifiedCfg) app.getModule()?._cmd_reload_config();

  console.log('[FS] Processed retroarch dir');
  app.getModule()?.retroArchSend('SHOW_MSG Processed retroarch dir');

  return true;
}

async function mount(storageLabel: string, isSyncOnce: boolean = false) {
  const hasRetroarchDir = await processRetroarchDir(storageLabel, isSyncOnce);
  if (hasRetroarchDir) return;

  const storagePath = `/mnt/${storageLabel}`;
  if (await exists(storagePath)) return;

  await mkdir(storagePath);
  const externalFS = await resolveMountConfig({ backend: Tizen, root: storageLabel, readonly: true });
  fs.mount(storagePath, externalFS);

  console.log(`[FS] Mounted external storage to ${storagePath}`);
  app.getModule()?.retroArchSend(`SHOW_MSG Mounted external storage to ${storagePath}`);
}

async function unmount(storageLabel: string) {
  const storagePath = `/mnt/${storageLabel}`;
  if (!(await exists(storagePath))) return;

  await fs.umount(storagePath);
  await rmdir(storagePath);

  console.log(`[FS] Unmounted external storage from ${storagePath}`);
  app.getModule()?.retroArchSend(`SHOW_MSG Unmounted external storage from ${storagePath}`);
}

export async function init() {
  if (!Tizen.isAvailable()) return;

  tizen.filesystem.addStorageStateChangeListener((storage) => {
    if (storage.type !== 'EXTERNAL') return;

    switch (storage.state) {
      case 'MOUNTED':
        mount(storage.label);

        break;
      case 'REMOVED':
      case 'UNMOUNTABLE':
        unmount(storage.label);

        break;
    }
  });

  const storages = await new Promise<FileSystemStorage[]>((resolve) => tizen.filesystem.listStorages(resolve));

  for (const storage of storages) {
    if (!(storage.type === 'EXTERNAL' && storage.state === 'MOUNTED')) continue;

    await mount(storage.label, true);
  }

  console.log('[FS] External storage initialized');
}
