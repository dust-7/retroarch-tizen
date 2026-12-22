// Tizen Filesystem API

export interface FileHandle {
  readonly path: string;

  seek(offset: number, whence?: 'BEGIN' | 'CURRENT' | 'END'): number;
  readData(size?: number): Uint8Array;
  writeData(data: Uint8Array): void;
  sync(): void;
  close(): void;
}

export interface FileFilter {
  name?: string;
  isFile?: boolean;
  isDirectory?: boolean;
  startModified?: Date;
  endModified?: Date;
  startCreated?: Date;
  endCreated?: Date;
}

export interface FileSystemStorage {
  readonly label: string;
  readonly type: 'INTERNAL' | 'EXTERNAL';
  readonly state: 'MOUNTED' | 'REMOVED' | 'UNMOUNTABLE';
}

export interface TizenApi {
  filesystem: {
    openFile(tizenPath: string, mode: 'a' | 'r' | 'rw' | 'rwo' | 'w', makeParents?: boolean): FileHandle;
    createDirectory(tizenPath: string, makeParents?: boolean, successCallback?: () => void, errorCallback?: (e: any) => void): void;
    deleteFile(tizenPath: string, successCallback?: () => void, errorCallback?: (e: any) => void): void;
    deleteDirectory(tizenPath: string, recursive?: boolean, successCallback?: () => void, errorCallback?: (e: any) => void): void;
    moveFile(tizenSourcePath: string, tizenDestinationPath: string, overwrite?: boolean, successCallback?: () => void, errorCallback?: (e: any) => void): void;
    moveDirectory(tizenSourcePath: string, tizenDestinationPath: string, overwrite?: boolean, successCallback?: () => void, errorCallback?: (e: any) => void): void;
    rename(tizenPath: string, newName: string, successCallback?: () => void, errorCallback?: (e: any) => void): void;
    listDirectory(tizenPath: string, successCallback: (names: string[], tizenPath: string) => void, errorCallback?: (e: any) => void, filter?: FileFilter): void;
    toURI(tizenPath: string): string;
    isFile(tizenPath: string): boolean;
    isDirectory(tizenPath: string): boolean;
    pathExists(tizenPath: string): boolean;
    listStorages(onsuccess: (storages: FileSystemStorage[]) => void, onerror?: (e: any) => void): void;
    addStorageStateChangeListener(onsuccess: (storage: FileSystemStorage) => void, onerror?: (e: any) => void): number;
  };
};

declare global {
  var tizen: TizenApi | undefined;
}

export const tizen = globalThis.tizen as TizenApi;
