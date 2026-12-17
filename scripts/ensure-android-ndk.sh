#!/usr/bin/env bash
# CI only: explicitly provision and verify the pinned side-by-side NDK.
set -euo pipefail
version="${1:?NDK version required}"
[[ "$version" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
sdk="${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}"
[[ -n "$sdk" && -d "$sdk" ]]
ndk="$sdk/ndk/$version"
manager="$(command -v sdkmanager || true)"
if [[ -z "$manager" ]]; then manager="$sdk/cmdline-tools/latest/bin/sdkmanager"; fi
test -x "$manager"
verified(){
  [[ -f "$ndk/source.properties" && -x "$ndk/ndk-build" && -x "$ndk/toolchains/llvm/prebuilt/linux-x86_64/bin/clang" ]] &&
  grep -Eq "^Pkg.Revision[[:space:]]*=[[:space:]]*${version//./\\.}[[:space:]]*$" "$ndk/source.properties" &&
  "$ndk/toolchains/llvm/prebuilt/linux-x86_64/bin/clang" --version >/dev/null
}
if verified; then echo "Verified existing Android NDK $version"; exit 0; fi
for attempt in 1 2 3; do
  echo "NDK $version installation attempt $attempt/3"
  if timeout 360 "$manager" --sdk_root="$sdk" --install "ndk;$version" && verified; then
    echo "Verified Android NDK $version"; exit 0
  fi
  # Never remove an installed SDK component or user files. Let sdkmanager
  # own its staging/cache and retry the failed package download.
  if [[ "$attempt" != 3 ]]; then sleep "$((attempt*10))"; fi
done
echo "::error::Unable to install and verify pinned NDK $version"
exit 1
