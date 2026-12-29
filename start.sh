#!/usr/bin/env bash
set -euo pipefail

cd "$(/usr/bin/dirname "$0")"
PROJECT_DIR="$(/usr/bin/pwd -P)"
PORT="${PORT:-3000}"
BUILD_DIR="$PROJECT_DIR/dist"

mkdir -p "$BUILD_DIR"
if [[ -f package.json ]]; then
  if [[ -d node_modules ]]; then
    echo "Dependencies already installed"
  else
    /usr/bin/time -p npm install --no-audit --no-fund
  fi
fi

# The project is a static Three.js app. Copy it into a dedicated built directory.
/usr/bin/time -p rm -rf "$BUILD_DIR"
/usr/bin/time -p mkdir -p "$BUILD_DIR"
for file in index.html style.css game.js; do
  /usr/bin/test -f "$file"
  /usr/bin/time -p cp "$file" "$BUILD_DIR/$file"
done

mkdir -p /home/runner/work/_temp/omgithub-web
printf '{"project":"%s","directory":"%s"}\n' "$PROJECT_DIR" "$BUILD_DIR" > /home/runner/work/_temp/omgithub-web/deployment-output.json

exec /usr/bin/time -p python3 -m http.server "$PORT" --bind 0.0.0.0 --directory "$BUILD_DIR"
