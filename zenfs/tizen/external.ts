import { fs, resolveMountConfig } from '@zenfs/core';
import { Tizen } from './backend';
import { tizen } from './api';

let hasSyncedPersistDir = false;

function syncDir(path: string, sourceRoot: string, destRoot: string) {
  let destEntries: string[] = fs.readdirSync(`${destRoot}/${path}`);
  const sourceEntries = fs.readdirSync(`${sourceRoot}/${path}`);

  for (const destEntry of destEntries) {
    if (!sourceEntries.includes(destEntry)) {
      fs.rmSync(`${destRoot}/${path}/${destEntry}`, { recursive: true });

      continue;
    }

    const destInode = fs.statSync(`${destRoot}/${path}/${destEntry}`);
    const sourceInode = fs.statSync(`${sourceRoot}/${path}/${destEntry}`);

    if (destInode.isDirectory() !== sourceInode.isDirectory() || destInode.size !== sourceInode.size) {
      fs.rmSync(`${destRoot}/${path}/${destEntry}`, { recursive: true });

      continue;
    }

    if (destInode.isDirectory()) syncDir(`${path}/${destEntry}`, sourceRoot, destRoot);
  }

  // refresh list
  destEntries = fs.readdirSync(`${destRoot}/${path}`);

  for (const sourceEntry of sourceEntries) {
    if (!destEntries.includes(sourceEntry)) {
      fs.cpSync(`${sourceRoot}/${path}/${sourceEntry}`, `${destRoot}/${path}/${sourceEntry}`, { recursive: true });
    }
  }
}

async function mount(storageLabel: string, isSyncOnce = false) {
  // mount temporarily to check if persistent dir exists
  const tempPath = `/tmp/${storageLabel}`;
  if (fs.existsSync(tempPath)) return;

  const externalFS = await resolveMountConfig({ backend: Tizen, root: storageLabel, readonly: true });

  fs.mkdirSync(tempPath, { recursive: true });
  fs.mount(tempPath, externalFS);

  if (fs.statSync(`${tempPath}/retroarch`, { throwIfNoEntry: false })?.isDirectory()) {
    // has persistent dir

    // when processing list of storages, do not sync subsequent persistent dirs
    if (isSyncOnce && hasSyncedPersistDir) return;

    console.log('[FS] Syncing persistent directory...');
    hasSyncedPersistDir = true;
    syncDir('/', `${tempPath}/retroarch`, '/home/web_user/retroarch/userdata/content');
    console.log('[FS] Synced persistent directory');
  } else {
    // mount storage to /mnt/

    const storagePath = `/mnt/${storageLabel}`;
    if (fs.existsSync(storagePath)) return;

    fs.mkdirSync(storagePath);
    fs.mount(storagePath, externalFS);

    console.log('[FS] Mounted external storage', storagePath);
  }

  // clean up temp mount
  fs.umountSync(tempPath);
  fs.rmdirSync(tempPath);
}

function unmount(storageLabel: string) {
  const storagePath = `/mnt/${storageLabel}`;
  if (!fs.existsSync(storagePath)) return;

  fs.umountSync(storagePath);
  fs.rmdirSync(storagePath);

  console.log('[FS] Unmounted external storage', storagePath);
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

  await new Promise<void>((resolve) => {
    tizen.filesystem.listStorages((storages) => {
      Promise.all(storages.map((storage) => {
        if (!(storage.type === 'EXTERNAL' && storage.state === 'MOUNTED')) return;

        return mount(storage.label, true);
      })).then(() => resolve());
    });
  });

  console.log('[FS] External storage initialized');
}
