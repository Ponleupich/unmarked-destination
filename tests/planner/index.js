// Lets `node --test tests/planner/` run every *.test.mjs file in this folder
// (Node treats a folder argument as a module and loads this file).
const fs = require('fs');
for (const f of fs.readdirSync(__dirname).filter(f => f.endsWith('.test.mjs')).sort()) import('./' + f);
