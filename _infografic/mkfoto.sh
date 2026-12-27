#!/bin/zsh
# Makes the pictures for infografic.html. Needs a local server on port 8011 and Playwright's headless Chromium.
cd "${0:A:h}"
B=$(ls -d ~/Library/Caches/ms-playwright/chromium_headless_shell-*/*/*headless* | grep -E 'shell$' | tail -1)
foto() { # name width height clicks hash
    local p=$(mktemp -d)
    "$B" --user-data-dir=$p --hide-scrollbars --force-prefers-reduced-motion --lang=nl --force-device-scale-factor=2 --window-size=$2,$3 \
        --virtual-time-budget=20000 --screenshot="$PWD/$1.png" "http://localhost:8011/_infografic/foto.html?do=${4//\#/%23}#$5" 2>/dev/null
    rm -rf "$p"
}
foto hoofd     1240 740 '' 'j=1840,1960&k=w'
foto grenzen   1240 740 '#w-items' 'j=1850,1978&k=w'
foto thema     1000 700 '#thema-knop' 'j=1900,nu&k=w'
foto vergelijk 1000 700 '' 's=albert-einstein,frank-sinatra,marilyn-monroe&j=1870,2005&k=w'
