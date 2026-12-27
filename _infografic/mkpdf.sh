#!/bin/zsh
# infografic.html -> ../tijdkaart.pdf (published) and tijdkaart-infografic.png. Needs a local server on port 8011 and Playwright's headless Chromium.
cd "${0:A:h}"
B=$(ls -d ~/Library/Caches/ms-playwright/chromium_headless_shell-*/*/*headless* | grep -E 'shell$' | tail -1)
U=http://localhost:8011/_infografic/infografic.html
"$B" --no-pdf-header-footer --virtual-time-budget=8000 --print-to-pdf="${PWD:h}/tijdkaart.pdf" $U 2>/dev/null
"$B" --hide-scrollbars --force-device-scale-factor=2.5 --window-size=1123,794 --virtual-time-budget=8000 --screenshot="$PWD/tijdkaart-infografic.png" $U 2>/dev/null
