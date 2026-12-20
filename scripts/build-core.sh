#!/bin/bash
set -e

if [[ -z "${GITHUB_WORKSPACE:-}" ]]; then
  GITHUB_WORKSPACE="$(realpath "$(dirname "$0")/..")"
  RUNNER_TEMP="$GITHUB_WORKSPACE/temp"
  mkdir -p "$RUNNER_TEMP"
fi

NAME=$1
OWNER="${2:-libretro}"
REPO=$3
SUBDIR="${4:-.}"
MAKEFILE="${5:-Makefile}"
EXTRA_FLAGS="${6:-}"

# set up Samsung Empscripten SDK
cd "$RUNNER_TEMP"
if [ ! -f emscripten.zip ]; then
  # SDK 1.39.4.7 from https://developer.samsung.com/smarttv/develop/extension-libraries/webassembly/download.html
  curl -L -o emscripten.zip https://developer.samsung.com/smarttv/file/a5013a65-af11-4b59-844f-2d34f14d19a9
fi
unzip -q emscripten.zip
cd ./emscripten-release-bundle/emsdk
patch fastcomp/emscripten/src/modules.js < "$GITHUB_WORKSPACE/scripts/patches/emscripten.patch"
./emsdk activate latest-fastcomp
source ./emsdk_env.sh

# clone repos
cd "$RUNNER_TEMP"
git clone --depth 1 "https://github.com/${OWNER}/${REPO}.git"
git clone --depth 1 https://github.com/dust-7/RetroArch.git

cd "$REPO"
git submodule update --init --depth 1
# apply patch to core's codebase
if [[ -f "$GITHUB_WORKSPACE/scripts/patches/$REPO.patch" ]]; then
    git apply "$GITHUB_WORKSPACE/scripts/patches/$REPO.patch"
fi

# build core bitcode
if [[ "$NAME" == "mgba" ]]; then
  # cmake
  mkdir -p build
  emcmake cmake -S "$SUBDIR" -B build -DCMAKE_BUILD_TYPE=Release -DLIBRETRO_STATIC=ON -DLIBRETRO_SUFFIX=_emscripten ${EXTRA_FLAGS}
  emmake cmake --build build --target "${NAME}_libretro" --config Release -- -j$(nproc)
  mv "build/${NAME}_libretro_emscripten.bc" "$RUNNER_TEMP/RetroArch/libretro_emscripten.bc"
else
  # make
  emmake make -C "$SUBDIR" -f "$MAKEFILE" platform=emscripten -j$(nproc) ${EXTRA_FLAGS}
  mv "$SUBDIR/${NAME}_libretro_emscripten.bc" "$RUNNER_TEMP/RetroArch/libretro_emscripten.bc"
fi

# compile to wasm
cd "$RUNNER_TEMP"/RetroArch
emmake make -f Makefile.tizen "LIBRETRO=${NAME}" -j$(nproc)
zip -q "$RUNNER_TEMP/${NAME}_libretro.zip" "${NAME}_libretro."{js,wasm}
