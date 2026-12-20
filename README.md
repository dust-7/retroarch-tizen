# RetroArch Tizen

This is a Tizen port of RetroArch, for Samsung TVs running Tizen 5.5 and above.

<img src="docs/images/main-menu.webp" alt="Main Menu" width="800" />
<img src="docs/images/content-downloader.webp" alt="Content Downloader" width="800" />

## Features

- **Single unified app:** Load cores and contents from RetroArch UI
- **Local storage:** Download cores and contents once; reload them locally
- **Working online updater:** Download cores, free content, cheats, overlays, and more
- **Supports Tizen 5.5+**: Runs on TVs with Tizen 5.5 and above

## Quick Start

- Install the app to your TV using [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) (search for RetroArch, dust-7 variant).
  - Or, download `RetroArch_v*.wgt` from [the latest release](https://github.com/dust-7/retroarch-tizen/releases/latest), under **Assets**.
- Run RetroArch on your TV. From the "missing files" prompt, select OK to download additional files.
  - If you cancelled the prompt, go to **Main Menu > Online Updater > Update Core Info Files** (required for running content).
- To download a core, go to **Main Menu > Load Core > Download a Core**.
- To download free content, go to **Main Menu > Online Updater > Content Downloader**.
  - Load the content by going to **Main Menu > Load Content > Downloads**.
- To load your own content, copy your files to a USB device and plug it to the TV.
  - Load the content by going to **Main Menu > Load Content > / > mnt > removable_sd\***.

## Guide

### TV remote

You can navigate the app with the TV remote. Most buttons can be rebound.

The **Back** button defaults to Escape, and allows you to exit the app. If you wish to rebind it to a menu back action:
- Go to **Settings > Input > RetroPad Binds > Port 1 Controls > A Button (Right)** and map it to **Back** button.
- Next, go to **Settings > Input > Hotkeys > Quit** and map it to another button.
- Finally, save your config by going to **Main Menu > Configuration File > Save Current Configuration**.

While a content is loaded (i.e. you're in a game), you can press the **Red A** or **Play/Pause** button to toggle the Quick Menu.

### External USB storage devices

When a `retroarch` folder is found in the root of a storage device, the contents are synced and persist on the app:
- Only the files and folders within `retroarch` will be transferred.
- The contents will be synced to Start Directory (one way sync).
- Contents not in `retroarch` will be removed from Start Directory.
- The contents are stored locally and persist on app restart, even after unplugging the storage device.

If a `retroarch` folder is not found in the root of a storage device, the device is mounted temporarily:
- The device will be mounted to `/mnt/`, e.g. `/mnt/removable_sda1/`.
- To load content from the device, go to **Main Menu > Load Content > / > mnt > removable_sd\***.
- When the device is unplugged, the mounted folder will be removed.

### Online Updater

You can download additional files from **Main Menu > Online Updater**.

| Label | Description | Zipped* |
| --- | --- | --- |
| **Core Downloader** | Cores for running content. ||
| **Content Downloader** | Free (legal) content. Requires a suitable core to run them. ||
| **Core Info Files** | Core metadata. Required to run content. ||
| **Assets** | Icons and fonts for the User Interface. | Yes |
| **Controller Profiles** | Does nothing. ||
| **Cheats** | Game cheats for extra lives and such. | Yes |
| **Databases** | Gives your contents a proper name from the database. ||
| **Overlays** | Border graphics. ||
| **GLSL Shaders** | GPU video filters. | Yes |

**\***: Zipped files require an app reload to take effect. Any of the following will work:
- **Main Menu > Restart**
- Quitting the app and relaunching it
- Loading a core or content

### Console

You can view the console by pressing the **Info** button on your TV remote or **~** (Shift + `) on your keyboard.

## Benchmarks

Some load times on v0.3.0 as experienced on a Samsung Q90 series TV:

**Fresh install**

- Load app to menu: 21s
- Menu restart (no core): 2s

**Gambatte**

- Load Tetris: 20s

**Genesis-Plus-GX**

- Load Sonic the Hedgehog: 20s

**FBNeo**
- Load Metal Slug: 2m 58s

**FBNeo (neogeo subset)**
- Load Metal Slug: 1m 17s

## Unstable (v0.x)

This app is still undergoing heavy development and is likely to be unstable. Features may be added, removed, or moved around. The app may crash unexpectedly. If you wish to avoid these early development issues, check back when the release reaches v1.x.

## Core requests

Development is currently focused on improving general performance, so expanding the cores list is not prioritised.

 If you want a core added, [create an issue](https://github.com/dust-7/retroarch-tizen/issues) for the core (or a list of cores). If the core already contains a build target for Emscripten (many cores do), it should be fairly trivial to add it in.

## Credits

This app relies heavily on the open source codebase from [RetroArch](https://github.com/libretro/RetroArch) and its [Emscripten build path](https://github.com/libretro/RetroArch/blob/master/pkg/emscripten/README.md) in particular. This app would not have been possible without their work.
