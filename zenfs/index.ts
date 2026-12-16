// polyfills for Chrome 69 (Tizen 5.5)
import 'core-js/actual/global-this';
import 'core-js/actual/object/from-entries';
import 'core-js/actual/object/has-own';
import 'core-js/actual/promise/with-resolvers';
import 'core-js/actual/string/at';
import 'core-js/actual/string/replace-all';

import { Zip } from '@zenfs/archives';
import { configure, InMemory } from '@zenfs/core';
import EmscriptenPlugin from '@zenfs/emscripten/plugin.js';
import { Tizen } from './tizen/backend';
import { init as externalStorageInit } from './tizen/external';
import { getCoreURI } from './tizen/utils';
import { mount as mountAssets } from './assets';

async function init() {
  const filters = await fetch('filters.zip');

  await configure({
    mounts: {
      '/home/web_user/retroarch': Tizen.isAvailable() ? {
        backend: Tizen,
        root: 'wgt-private/retroarch',
      } : InMemory,
      '/home/web_user/retroarch/bundle/filters': {
        backend: Zip,
        data: await filters.arrayBuffer(),
      },
      '/mnt': InMemory,
    },
  });

  await mountAssets();

  console.log('[FS] Filesystem initialized');
}

export {
  init,
  EmscriptenPlugin,
  externalStorageInit,
  getCoreURI,
  mountAssets,
};
