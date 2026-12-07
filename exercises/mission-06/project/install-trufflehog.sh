#!/usr/bin/env bash
set -euo pipefail

# Only the Ubuntu GitHub-hosted runner needs this installation step.
archive="$RUNNER_TEMP/trufflehog_3.99.8_linux_amd64.tar.gz"
url='https://github.com/trufflesecurity/trufflehog/releases/download/v3.99.8/trufflehog_3.99.8_linux_amd64.tar.gz'
curl --fail --silent --show-error --location --output "$archive" "$url"
printf '%s  %s\n' '7c3b02f160f28929a467e29e20fba98746e0729f6e37c3c25761e4f8789abe08' "$archive" | sha256sum --check
tar -xzf "$archive" -C "$RUNNER_TEMP" trufflehog
printf '%s\n' "$RUNNER_TEMP" >> "$GITHUB_PATH"
