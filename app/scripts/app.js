'use strict';

const app = (() => {
  let Module;
  const ModuleBase = {
    noInitialRun: true,
    retroArchSend: function (msg) {
      this.EmscriptenSendCommand(msg);
    },
    retroArchRecv: function () {
      return this.EmscriptenReceiveCommandReply();
    },
    retroArchExit: (core, content) => {
      // "Quit"
      if (core === 0) {
        console.log('[APP] Exiting...');
        if (typeof tizen === 'object') tizen.application.getCurrentApplication().exit();

        return;
      }

      // "Restart"
      relaunch(core, content);
    },
    print: console.log,
    printErr: console.log,
    canvas: document.getElementById('canvas'),
  };

  async function loadCore(core = 'dummy', content = '--menu') {
    ModuleBase.arguments = ['-v', content, '-c', '/home/web_user/retroarch/userdata/retroarch.cfg'];
    ModuleBase.corePath = `/home/web_user/retroarch/cores/${core}_libretro.wasm`;
    ModuleBase.locateFile = (path) => core === 'dummy' ? 'retroarch.wasm' : ZenFS.getCoreURI(path);

    // load core script
    if (typeof window[`libretro_${core}`] !== 'function') {
      const script = document.createElement('script');
      script.id = `${core}-script`;
      script.src = core === 'dummy' ? 'retroarch.js' : ZenFS.getCoreURI(`${core}_libretro.js`);

      await new Promise((resolve) => {
        script.onload = resolve;
        document.body.appendChild(script);
      });
    }

    console.log('[APP] Initializing module...');

    await new Promise((resolve) => {
      Module = window[`libretro_${core}`](Object.assign({}, ModuleBase)).then(() => resolve());
    });

    console.log('[APP] Module initialized');
  }

  function mountFS() {
    const zfs = new ZenFS.EmscriptenPlugin(undefined, Module.FS);
    Module.FS.mount(zfs, { root: '/home' }, '/home');
    Module.FS.mkdir('/mnt');
    Module.FS.mount(zfs, { root: '/mnt' }, '/mnt');

    console.log('[APP] Filesystem mounted to module');
  }

  function reconnectGamepads() {
    let gamepads = navigator.getGamepads();
    if (typeof gamepads === 'object') gamepads = Object.values(gamepads); // tizen quirk

    gamepads.forEach(gamepad => {
      if (!gamepad) return;

      const event = new Event('gamepadconnected');
      event.gamepad = gamepad;
      window.dispatchEvent(event);
    });
  }

  async function relaunch(corePath, content) {
    loadingScreen.show();
    // wait for loading screen to be displayed
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    if (!corePath) corePath = ModuleBase.corePath;
    if (!content) content = '--menu';

    // parse core name from full path ("/home/web_user/retroarch/cores/NAME_libretro.wasm")
    const core = corePath.split('/').pop().replace('_libretro.wasm', '');

    Module = null;

    await Promise.all([
      loadCore(core, content),
      ZenFS.mountAssets(),
    ]);

    mountFS();
    Module.callMain(Module.arguments);
    reconnectGamepads();
    loadingScreen.hide();
  }

  // returns a reference to the current Module
  function getModule() {
    return Module;
  }

  (async () => {
    await Promise.all([
      loadCore(),
      ZenFS.init(),
    ]);

    mountFS();

    // if the first writeFile() from Emscripten to ZenFS points to TizenFS, that file remains cached in vcache,
    // causing stale reads. this hack works around the issue by being the first writeFile() before Module is run.
    Module.FS.writeFile('/home/x', new Uint8Array());
    Module.FS.unlink('/home/x');

    Module.callMain(Module.arguments);

    // only set LIBRARY_PATH after retroarch dirs are created by Module.callMain()
    ModuleBase.preRun = () => {
      Module.ENV['LIBRARY_PATH'] = Module.corePath;
    };

    // when LIBRARY_PATH points to non-existent path, Emscripten turns that path into the root dir.
    // this causes issues with relative paths within retroarch.cfg.
    // so, create a file at LIBRARY_PATH to block that path from becoming a dir.
    Module.FS.writeFile('/home/web_user/retroarch/cores/dummy_libretro.wasm', new Uint8Array());

    loadingScreen.hide();

    ZenFS.externalStorageInit();
  })();

  return {
    getModule,
  };
})();
