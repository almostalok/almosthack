const fs = require('fs'),
  esbuild = require('esbuild');
const result = esbuild.buildSync({
  stdin: {
    contents:
      "import React from 'react';import {createRoot} from 'react-dom/client';import Experience from './src/demo/Experience';createRoot(document.getElementById('root')).render(<Experience landing offline/>);",
    resolveDir: process.cwd() + '/apps/web',
    loader: 'tsx',
  },
  outfile: 'out.js',
  bundle: true,
  write: false,
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
});
const [js, styles] = ['js', 'css'].map(
  (ext) => result.outputFiles.find((f) => f.path.endsWith(ext)).text
);
const font = fs
  .readFileSync('apps/web/src/app/fonts/ibm-plex-sans-latin-wght-normal.woff2')
  .toString('base64');
const mono = fs
  .readFileSync('apps/web/src/app/fonts/ibm-plex-mono-latin-400-normal.woff2')
  .toString('base64');
const css =
  '@font-face{font-family:PlexMono;src:url(data:font/woff2;base64,' +
  mono +
  ') format("woff2")}' +
  '@font-face{font-family:Plex;src:url(data:font/woff2;base64,' +
  font +
  ') format("woff2");font-weight:100 700}:root{--font-stride:Plex;--font-ibm-plex-mono:PlexMono}' +
  styles;
const license = fs.readFileSync('apps/web/src/app/fonts/ibm-plex-sans-LICENSE.txt', 'utf8');
fs.writeFileSync(
  '../Stride-Demo.html',
  '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Stride | Interactive demo</title><style>' +
    css +
    '</style><div id="root"></div><script>' +
    js.replaceAll('</script', '<\\/script') +
    '</script><!--' +
    license +
    fs.readFileSync('apps/web/src/app/fonts/fontsource-ibm-plex-mono-5.3.2.txt', 'utf8') +
    '--></html>'
);
