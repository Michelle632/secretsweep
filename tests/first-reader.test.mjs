import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import * as esm from '../src/index.mjs';

const cjs = createRequire(import.meta.url)('../cjs/index.cjs');
const TOKEN = 'ghp_' + 'kQ7xZ2mW9pLrT4vB8nHs3dFg6jYcAeUi0oP1';
const JWT = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJrOXgyIn0.Zk8vQ2pLm7Rt4XcB';

for (const [kind, api] of [['esm', esm], ['cjs', cjs]]) {
  test('the JWT detector is linear (' + kind + ')', () => {
    for (const text of ['eyJaaaaaaaa-'.repeat(16000), 'eyJaaaaaaaa-'.repeat(8000) + '.' + 'a-'.repeat(50000)]) {
      const start = process.cpuUsage();
      api.scanText(text);
      const used = process.cpuUsage(start);
      assert.ok((used.user + used.system) / 1e6 < 1.5, 'scan took too long');
    }
  });

  test('the JWT detector still finds tokens (' + kind + ')', () => {
    for (const before of ['', 'x=', 'token-', 'a.', '"']) {
      const [finding] = api.scanText(before + JWT + '"');
      assert.equal(finding.detector, 'jwt-in-config', before);
      assert.equal(finding.column, before.length + 1, before);
      assert.equal(finding.fingerprint, api.scanText(JWT)[0].fingerprint, before);
    }
  });

  // git prints merges as combined diffs with one marker column per parent.
  test('secrets added by a merge are found (' + kind + ')', () => {
    const diff = ['diff --cc x', 'index 1111111,2222222..3333333', '--- a/x', '+++ b/x',
      '@@@ -1,1 -1,2 +1,4 @@@', '  a', '- old', ' +side', '++k="' + TOKEN + '"', ''].join('\n');
    assert.deepEqual(api.scanDiff(diff).map((f) => [f.file, f.line, f.detector]), [['x', 3, 'github-pat']]);
  });

  test('quoted paths are decoded as UTF-8 (' + kind + ')', () => {
    const diff = ['diff --git "a/\\303\\251" "b/\\303\\251"', '--- /dev/null', '+++ "b/\\303\\251"', '@@ -0,0 +1 @@', '+k="' + TOKEN + '"', ''].join('\n');
    assert.equal(api.scanDiff(diff)[0].file, '\u00e9');
  });
}
