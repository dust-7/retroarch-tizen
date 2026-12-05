// polyfills for Chrome 69 (Tizen 5.5)
import 'core-js/actual/global-this';
import 'core-js/actual/object/from-entries';
import 'core-js/actual/object/has-own';
import 'core-js/actual/string/at';
import 'core-js/actual/string/replace-all';

import { configure, InMemory } from '@zenfs/core';
import EmscriptenPlugin from '@zenfs/emscripten/plugin.js';

async function init() {
  await configure({
    mounts: {
      '/home/web_user/retroarch': {
        backend: InMemory,
      },
      '/mnt': {
        backend: InMemory,
      },
    },
  });
}

export {
  init,
  EmscriptenPlugin,
};
