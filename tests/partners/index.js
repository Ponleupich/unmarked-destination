// Lets `node --test tests/partners/` run every *.test.mjs file in this folder:
// Node 22 runs a folder given on the command line as a module, which loads this file.
const { readdirSync } = require('node:fs');
for (const file of readdirSync(__dirname).sort()) {
  if (/\.test\.m?js$/.test(file)) import('./' + file);
}
