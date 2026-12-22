# RetroArch Tizen

This is a Tizen port of RetroArch, for Samsung TVs running Tizen 5.5 and above.

<img src="docs/images/main-menu.webp" alt="Main Menu" width="800" />
<img src="docs/images/content-downloader.webp" alt="Content Downloader" width="800" />

## Features

- **Single unified app:** Load cores and contents from RetroArch UI
- **Local storage:** Download cores and contents once; reload them locally
- **Backup and restore:** Import/export configs, game save files, screenshots, etc
- **Online updater:** Download cores, free content, cheats, overlays, and more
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

When you plug in a storage device, it is mounted under `/mnt` (e.g. `/mnt/removable_sda1`). Load content from it via **Main Menu > Load Content > / > mnt > removable_sd\***. The mount point is removed when the device is unplugged.

To store or export files to/from the app, create a `retroarch` folder in the root of the device.

- **Export:** Create an empty `export` folder (`/retroarch/export`). The app copies certain userdata folders (marked in the table below) to it.
- **Sync:** Create one or more folders named after a userdata folder (e.g. `/retroarch/content`) to sync its contents to the app.
  - Only folders matching the names in the table below are recognized.
  - Sync is one-way mirrored; files not on the device will be deleted from the app.
  - Only userdata folders that are on the device are synced; other folders are left untouched.
  - Synced data persists in the app, even after unplugging.
- Devices with a `retroarch` folder in root are not mounted to `/mnt`

| Folder Name | Description | Exported |
| --- | --- | --- |
| **cheats** | Game cheats ||
| **config** | Configuration files, controller remaps | Yes |
| **content** | Game contents, to be run by cores (this is **Start Directory**) ||
| **downloads** | Downloaded content ||
| **logs** | System logs | Yes |
| **playlists** | Content playlists | Yes |
| **saves** | Game save files | Yes |
| **screenshots** | Screenshots | Yes |
| **states** | Game save states | Yes |
| **system** | System files e.g. bios ||
| **thumbnails** | Game thumbnails ||
| **retroarch.cfg** | Default config file (not a folder) | Yes |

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
