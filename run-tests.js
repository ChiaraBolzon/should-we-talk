// Runs the same suite as tests.html, from the command line: node run-tests.js
import { results } from './js/tests.js';
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.name}${r.err ? ' -> ' + r.err : ''}`);
const failed = results.filter((r) => !r.ok).length;
console.log(`\n${results.length - failed}/${results.length} passed`);
process.exitCode = failed ? 1 : 0;
