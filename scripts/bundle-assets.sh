#!/bin/bash
set -e

# GITHUB_WORKSPACE="$(realpath "$(dirname "$0")/..")"
# RUNNER_TEMP="$GITHUB_WORKSPACE/temp"
# mkdir -p "$RUNNER_TEMP"

cd "$RUNNER_TEMP"
curl -L -o nightly.7z https://buildbot.libretro.com/nightly/emscripten/RetroArch.7z

# content
content_paths=()
while IFS= read -r folder; do
  content_paths+=("retroarch/assets/cores/$folder/*")
done < "$GITHUB_WORKSPACE/site/assets/cores/.index-dirs"
7z x nightly.7z "${content_paths[@]}"
mv retroarch/assets/cores/* "$GITHUB_WORKSPACE/site/assets/cores"

# repackage bundle.zip
7z x nightly.7z retroarch/assets/frontend/bundle.zip.*
cat retroarch/assets/frontend/bundle.zip.* > bundle.zip
unzip -q bundle.zip \
  bundle/assets/glui/* \
  bundle/assets/ozone/{bold,regular}.ttf \
  bundle/assets/ozone/png/{dark/*,sidebar/*,cursor_border.png,retroarch.png} \
  bundle/assets/sounds/* \
  bundle/assets/xmb/monochrome/font.ttf \
  bundle/assets/xmb/monochrome/png/{achievement-list,add,add-favorite,arrow,battery-*,bluetooth,clock,close,core*,cursor,database,default,default-content,dialog-slice,disc,favorites,favorites-content,file,folder,history,image,images,input_*,key,key-hover,loadstate,menu_*,movie,music,musics,netplay,off,on,pointer,reload,rename,resume,retroarch,run,savestate,screenshot,setting,settings,subsetting,undo,wifi,zip}.png \
  "bundle/assets/xmb/monochrome/png/Libretro - Pad.png" \
  "bundle/database/rdb/FBNeo - Arcade Games.rdb" \
  "bundle/database/rdb/Nintendo - Game Boy Advance.rdb" \
  "bundle/database/rdb/Nintendo - Game Boy Color.rdb" \
  "bundle/database/rdb/Nintendo - Game Boy.rdb" \
  "bundle/database/rdb/Nintendo - Nintendo DS.rdb" \
  "bundle/database/rdb/Nintendo - Nintendo Entertainment System.rdb" \
  "bundle/database/rdb/Nintendo - Super Nintendo Entertainment System.rdb" \
  "bundle/database/rdb/Sega - Mega Drive - Genesis.rdb" \
  bundle/info/{fbneo,fceumm,gambatte,genesis_plus_gx,melonds,mgba,snes9x}_libretro.info \
  -d .

printf '%s\n' 'display_name = "No Core"' > bundle/info/dummy_libretro.info
touch bundle/info/core_info.refresh

mkdir -p "$GITHUB_WORKSPACE/site/assets/frontend"
(cd bundle/assets && zip -rq "$GITHUB_WORKSPACE/site/assets/frontend/assets.zip" .)
(cd bundle/database/rdb && zip -rq "$GITHUB_WORKSPACE/site/assets/frontend/database-rdb.zip" .)
(cd bundle/info && zip -rq "$GITHUB_WORKSPACE/site/assets/frontend/info.zip" .)

# autoconfig.zip (empty zip)
mkdir -p empty
rm -rf empty/*
7z a "$GITHUB_WORKSPACE/site/assets/frontend/autoconfig.zip" empty/*
