#!/bin/bash
# Gets the farm on a Mac, or brings it up to date:
# curl -fsSL https://raw.githubusercontent.com/TurtleBai/cowcatbird-farm/main/mac.sh | bash
set -euo pipefail

stop() {
  printf '\n%s\n' "$1" >&2
  exit 1
}

# All in one function, so nothing runs if the download is cut off halfway.
main() {
  local home="${COWCATBIRD_HOME:-$HOME/cowcatbird-farm}"
  local from="https://github.com/TurtleBai/cowcatbird-farm.git"
  local branch="${COWCATBIRD_BRANCH:-main}"

  [ "$(uname -s)" = "Darwin" ] || stop "This one is for Macs. On Windows, follow the steps in the README."
  if ! xcode-select -p >/dev/null 2>&1; then
    xcode-select --install >/dev/null 2>&1 || true
    stop "Your Mac needs Apple's command line tools first. Click Install in the window that opened, wait for it to finish, then paste the line again."
  fi

  if [ -d "$home/.git" ]; then
    echo "Getting the newest farm..."
    git -C "$home" fetch -q origin "$branch"
    git -C "$home" merge -q --ff-only FETCH_HEAD || stop "The files in $home were changed by hand, so they were left alone."
  elif [ -e "$home" ]; then
    stop "There is already something else at $home. Move it away, then paste the line again."
  else
    echo "Getting the farm..."
    git clone -q --branch "$branch" "$from" "$home"
  fi
  cd "$home"

  local major=0
  if command -v node >/dev/null 2>&1 && command -v npx >/dev/null 2>&1; then
    major="$(node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0)"
  fi
  if [ "$major" -lt 26 ]; then
    if [ ! -x .node/bin/node ]; then
      echo "Getting Node, only for this folder..."
      local site="https://nodejs.org/dist/latest-v26.x" chip="x64" line file
      [ "$(sysctl -n hw.optional.arm64 2>/dev/null || echo 0)" = "1" ] && chip="arm64"
      line="$(curl -fsSL "$site/SHASUMS256.txt" | grep "darwin-$chip.tar.gz\$")"
      file="${line##* }"
      rm -rf .node .node-new
      mkdir .node-new
      curl -fsSL "$site/$file" -o ".node-new/$file"
      (cd .node-new && echo "$line" | shasum -a 256 -c - >/dev/null) || stop "The Node download was damaged. Paste the line again."
      tar -xzf ".node-new/$file" -C .node-new --strip-components 1
      rm ".node-new/$file"
      mv .node-new .node
    fi
    export PATH="$home/.node/bin:$PATH"
  fi

  node build.mjs "$@" </dev/null
  echo
  echo "First time only: that View menu is at the top of the screen while T3 Code is open."
}

main "$@"
