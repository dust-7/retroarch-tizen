#!/bin/bash
set -e

if [[ -z "${GITHUB_WORKSPACE:-}" ]]; then
  GITHUB_WORKSPACE="$(realpath "$(dirname "$0")/..")"
  RUNNER_TEMP="$GITHUB_WORKSPACE/temp"
  mkdir -p "$RUNNER_TEMP"
fi

CONTENT_BASE_URL="https://buildbot.libretro.com/assets/cores"
FRONTEND="$GITHUB_WORKSPACE/site/assets/frontend"
mkdir -p "$FRONTEND"

# content
cd "$GITHUB_WORKSPACE/site/assets/cores"
while IFS= read -r platform; do
  wget -nv -r -np -nH --cut-dirs=3 -R "index.html*,robots.txt" -P "$platform" "$CONTENT_BASE_URL/$platform/"
  wget -nv -P "$platform" "$CONTENT_BASE_URL/$platform/.index"
done < .index-dirs

cd "$RUNNER_TEMP"
wget -nv https://buildbot.libretro.com/assets/frontend/{assets,cheats,database-rdb,info,overlays,shaders_glsl}.zip

# assets
rm -rf staging && mkdir staging
unzip -q assets.zip \
  glui/* \
  ozone/* \
  rgui/* \
  sounds/* \
  xmb/monochrome/* \
  -d staging
(cd staging && zip -rq .assets.zip . && zip -q "$FRONTEND/assets.zip" .assets.zip)

# autoconfig (empty zip)
rm -rf staging && mkdir staging
7z a "$FRONTEND/autoconfig.zip" staging/* -bso0

# cheats
rm -rf staging && mkdir staging
unzip -q cheats.zip \
  "FBNeo - Arcade Games/"* \
  "Nintendo - Game Boy/"* \
  "Nintendo - Game Boy Advance/"* \
  "Nintendo - Game Boy Color/"* \
  "Nintendo - Nintendo 64/"* \
  "Nintendo - Nintendo 64 (Aleck64)/"* \
  "Nintendo - Nintendo 64 (iQue)/"* \
  "Nintendo - Nintendo 64 (Unreleased)/"* \
  "Nintendo - Nintendo DS/"* \
  "Nintendo - Nintendo Entertainment System/"* \
  "Nintendo - Super Nintendo Entertainment System/"* \
  "Sega - Mega Drive - Genesis/"* \
  "Sony - PlayStation/"* \
  -d staging
(cd staging && zip -rq .cheats.zip . && zip -q "$FRONTEND/cheats.zip" .cheats.zip)

# database-rdb
rm -rf staging && mkdir staging
unzip -q database-rdb.zip \
  "FBNeo - Arcade Games.rdb" \
  "Nintendo - Game Boy Advance.rdb" \
  "Nintendo - Game Boy Color.rdb" \
  "Nintendo - Game Boy.rdb" \
  "Nintendo - Nintendo DS.rdb" \
  "Nintendo - Nintendo Entertainment System.rdb" \
  "Nintendo - Super Nintendo Entertainment System.rdb" \
  "Sega - Mega Drive - Genesis.rdb" \
  "Sony - PlayStation.rdb" \
  -d staging
(cd staging && zip -rq "$FRONTEND/database-rdb.zip" .)

# info
rm -rf staging && mkdir staging
mapfile -t core_names < <(jq -r '.[].name' "$GITHUB_WORKSPACE/scripts/cores.json")
unzip -q info.zip core_info.refresh "${core_names[@]/%/_libretro.info}" -d staging
printf '%s\n' 'display_name = "No Core"' > staging/dummy_libretro.info
(cd staging && zip -rq "$FRONTEND/info.zip" .)

# overlays
rm -rf staging && mkdir staging
unzip -q overlays.zip \
  borders/* \
  effects/* \
  -d staging
(cd staging && zip -rq "$FRONTEND/overlays.zip" .)

# shaders_glsl
mv shaders_glsl.zip .shaders_glsl.zip
zip -q "$FRONTEND/shaders_glsl.zip" .shaders_glsl.zip
