import {
  constants,
  FileSystem,
  Readonly,
  Sync,
  Inode,
  type Backend,
  type InodeLike,
  type CreationOptions,
} from '@zenfs/core';
import { basename, dirname } from '@zenfs/core/path';
import { withErrno } from 'kerium';
import { tizen, type FileHandle } from './api';

interface Dentry {
  inode: Inode;
  children: Set<string>;
  missingSize?: boolean;
}

interface DentryOptions {
  isDirectory: boolean;
  inode?: Inode;
  size?: number;
}

export class TizenFS extends Sync(FileSystem) {
  private readonly root: string;
  private nextIno = 1n;
  private dentryCache = new Map<string, Dentry>();
  private readHandle: FileHandle | null = null;
  private writeHandle: FileHandle | null = null;

  public constructor(root: string) {
    super(0x747a6673, 'tizenfs');
    this.root = root;
    this.attributes.set('no_atime', true);
    this.attributes.set('sync', true);

    this.dentryCache.set('/', {
      inode: new Inode({
        ino: this.nextIno++,
        mode: constants.S_IFDIR | 0o777,
        size: 0,
        nlink: 2,
      }),
      children: new Set(),
    });
  }

  private tizenPath(path: string): string {
    return this.root + path;
  }

  private addDentry(path: string, options: DentryOptions): Dentry {
    const parentDentry = this.dentryCache.get(dirname(path));
    if (!parentDentry) throw withErrno('ENOENT');

    const dentry: Dentry = {
      inode: options.inode || new Inode({
        ino: this.nextIno++,
        mode: options.isDirectory ? constants.S_IFDIR | 0o777 : constants.S_IFREG | 0o666,
        size: options.size ?? 0,
        nlink: options.isDirectory ? 2 : 1,
      }),
      children: new Set(),
    };

    // creating an Inode with undefined size returns size as 0, so we use another flag to track undefined size
    if (!options.isDirectory && !options.inode && options.size === undefined) dentry.missingSize = true;

    this.dentryCache.set(path, dentry);
    parentDentry.children.add(basename(path));

    return dentry;
  }

  private deleteDentry(path: string): void {
    const parentDentry = this.dentryCache.get(dirname(path));
    if (!parentDentry) throw withErrno('ENOENT');

    const dentry = this.dentryCache.get(path);

    if (dentry) {
      if (dentry.children.size > 0) throw withErrno('ENOTEMPTY');

      this.dentryCache.delete(path);
    }

    parentDentry.children.delete(basename(path));
  }

  public async init() {
    if (!tizen.filesystem.pathExists(this.root)) {
      await new Promise<void>((resolve, reject) => {
        tizen.filesystem.createDirectory(this.root, true, () => resolve(), reject);
      });
    }

    // tizen.filesystem.isDirectory is async, so cache all dirs in advance
    const cacheDir = (path: string): Promise<void> => {
      return new Promise((resolve, reject) => {
        tizen.filesystem.listDirectory(
          this.tizenPath(path),
          async (names, _tizenPath) => {
            for (const name of names) {
              const childPath = `${path === '/' ? '' : path}/${name}`;
              const isDirectory = tizen.filesystem.isDirectory(this.tizenPath(childPath));

              // for files, skip fetching file size for faster caching
              this.addDentry(childPath, { isDirectory });

              if (isDirectory) await cacheDir(childPath);
            }

            resolve();
          },
          (e) => reject(e),
        );
      });
    };

    await cacheDir('/');
  }

  public override renameSync(oldPath: string, newPath: string): void {
    const oldDentry = this.dentryCache.get(oldPath);
    if (!oldDentry) throw withErrno('ENOENT');
    const existingDentry = this.dentryCache.get(newPath);
    const isDirectory = (oldDentry.inode.mode & constants.S_IFMT) === constants.S_IFDIR;

    if (isDirectory) {
      // cannot move to existing directory
      if (existingDentry) throw withErrno('EISDIR');

      tizen.filesystem.moveDirectory(this.tizenPath(oldPath), this.tizenPath(newPath), true);
    } else {
      // can overwrite existing files
      if (existingDentry) this.unlinkSync(newPath);

      // move file to new dir
      if (dirname(oldPath) !== dirname(newPath)) {
        tizen.filesystem.moveFile(this.tizenPath(oldPath), this.tizenPath(dirname(newPath)));
      }

      // rename file inside new dir
      if (basename(oldPath) !== basename(newPath)) {
        tizen.filesystem.rename(`${this.tizenPath(dirname(newPath))}/${basename(oldPath)}`, basename(newPath));
      }
    }

    this.addDentry(newPath, { isDirectory, inode: oldDentry.inode });
    this.deleteDentry(oldPath);

    if (this.readHandle?.path === this.tizenPath(newPath)) {
      this.readHandle.close();
      this.readHandle = null;
    }
  }

  public override statSync(path: string): Inode {
    const dentry = this.dentryCache.get(path);
    if (!dentry) throw withErrno('ENOENT');

    // file dentries are cached without size during init()
    if (dentry.missingSize) {
      const handle = tizen.filesystem.openFile(this.tizenPath(path), 'r');
      dentry.inode.size = handle.seek(0, 'END');
      handle.close();

      delete dentry.missingSize;
    }

    return dentry.inode;
  }

  public override touchSync(path: string, _metadata: Partial<InodeLike>): void {
    if (!this.dentryCache.has(path)) throw withErrno('ENOENT');

    // resizing with metadata.size is not implemented
  }

  public override createFileSync(path: string, _options: CreationOptions): Inode {
    const parentDentry = this.dentryCache.get(dirname(path));
    if (!parentDentry || (parentDentry.inode.mode & constants.S_IFMT) !== constants.S_IFDIR) throw withErrno('ENOENT');
    if (this.dentryCache.get(path)) throw withErrno('EEXIST');

    if (this.writeHandle !== null) {
      this.writeHandle.close();
      this.writeHandle = null;
    }

    this.writeHandle = tizen.filesystem.openFile(this.tizenPath(path), 'w', false);

    const dentry = this.addDentry(path, { isDirectory: false, size: 0 });

    return dentry.inode;
  }

  public override unlinkSync(path: string): void {
    const dentry = this.dentryCache.get(path);
    if (!dentry) throw withErrno('ENOENT');
    if ((dentry.inode.mode & constants.S_IFMT) === constants.S_IFDIR) throw withErrno('EISDIR');

    tizen.filesystem.deleteFile(this.tizenPath(path));
    this.deleteDentry(path);
  }

  public override rmdirSync(path: string): void {
    const dentry = this.dentryCache.get(path);
    if (!dentry) throw withErrno('ENOENT');
    if (dentry.children.size > 0) throw withErrno('ENOTEMPTY');

    tizen.filesystem.deleteDirectory(this.tizenPath(path), false);
    this.deleteDentry(path);
  }

  public override mkdirSync(path: string, _options: CreationOptions): Inode {
    const parentDentry = this.dentryCache.get(dirname(path));
    if (!parentDentry || (parentDentry.inode.mode & constants.S_IFMT) !== constants.S_IFDIR) throw withErrno('ENOENT');
    if (this.dentryCache.get(path)) throw withErrno('EEXIST');

    tizen.filesystem.createDirectory(this.tizenPath(path), true);
    const dentry = this.addDentry(path, { isDirectory: true });

    return dentry.inode;
  }

  public override readdirSync(path: string): string[] {
    const dentry = this.dentryCache.get(path);
    if (!dentry || (dentry.inode.mode & constants.S_IFMT) !== constants.S_IFDIR) throw withErrno('ENOENT');

    return Array.from(dentry.children);
  }

  public override linkSync(_target: string, _link: string): void {
    throw withErrno('ENOTSUP');
  }

  public override syncSync(): void {
    if (this.writeHandle) this.writeHandle.sync();
  }

  public override readSync(path: string, buffer: Uint8Array, start: number, end: number): number {
    const dentry = this.dentryCache.get(path);
    if (!dentry) throw withErrno('ENOENT');
    if ((dentry.inode.mode & constants.S_IFMT) === constants.S_IFDIR) throw withErrno('EISDIR');

    if (this.readHandle && this.readHandle.path !== this.tizenPath(path)) {
      this.readHandle.close();
      this.readHandle = null;
    }

    if (!this.readHandle) {
      this.readHandle = tizen.filesystem.openFile(this.tizenPath(path), 'r');
    }

    this.readHandle.seek(start, 'BEGIN');

    // some operations (such as loading a core .wasm) do not call readSync() in chunks, so we chunk manually
    const chunkSize = 512 * 1024; // 512 KB
    const totalRead = Math.min(end - start, buffer.length);

    for (let offset = 0; offset < totalRead; offset += chunkSize) {
      const readSize = offset + chunkSize > totalRead ? totalRead - offset : chunkSize;
      const chunk = this.readHandle.readData(readSize);
      buffer.set(chunk, offset);
    }

    return totalRead;
  }

  public override writeSync(path: string, buffer: Uint8Array, offset: number): number {
    const tizenPath = this.tizenPath(path);

    const dentry = this.dentryCache.get(path);
    if (dentry && (dentry.inode.mode & constants.S_IFMT) === constants.S_IFDIR) throw withErrno('EISDIR');

    if (this.writeHandle && this.writeHandle.path !== this.tizenPath(path)) {
      this.writeHandle.close();
      this.writeHandle = null;
    }

    if (!this.writeHandle) {
      this.writeHandle = tizen.filesystem.openFile(tizenPath, dentry ? 'rw' : 'w', true);
    }

    this.writeHandle.seek(offset, 'BEGIN');

    // some operations (such as downloading a core .zip) do not call writeSync() in chunks, so we chunk manually
    const chunkSize = 512 * 1024; // 512 KB

    for (let begin = 0; begin < buffer.length; begin += chunkSize) {
      const chunk = buffer.subarray(begin, Math.min(begin + chunkSize, buffer.length));
      this.writeHandle.writeData(chunk);
    }

    const end = offset + buffer.length;
    if (dentry) {
      dentry.inode.size = Math.max(dentry.inode.size, end);
    } else {
      this.addDentry(path, { isDirectory: false, size: end });
    }

    return buffer.length;
  }
}

export class TizenReadFS extends Readonly(TizenFS) { }

export interface TizenOptions {
  // root location on Tizen, e.g. 'wgt-private' or 'wgt-private/foo/bar'
  root: string;
  readonly?: boolean;
}

const _Tizen = {
  name: 'TizenStorage',
  options: {
    root: { type: 'string', required: true },
    readonly: { type: 'boolean', required: false },
  },
  isAvailable(): boolean {
    return typeof tizen === 'object' && typeof tizen.filesystem === 'object';
  },
  async create({ root, readonly }: TizenOptions): Promise<TizenFS> {
    const fs = readonly ? new TizenReadFS(root) : new TizenFS(root);
    await fs.init();
    return fs;
  },
} as const satisfies Backend<TizenFS, TizenOptions>;
type _Tizen = typeof _Tizen;
export interface Tizen extends _Tizen { }
export const Tizen: Tizen = _Tizen;
