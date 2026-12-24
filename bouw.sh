#!/bin/sh
npx esbuild src/plugin.js --bundle --platform=node --target=node20 --format=esm --outfile=com.pa1m.station.sdPlugin/bin/plugin.js --banner:js="import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);"
