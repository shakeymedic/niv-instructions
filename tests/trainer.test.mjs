// Checks the ideal body weight the trainer uses for tidal volume targets (Devine, as used by
// ARDSNet: men 50 kg, women 45.5 kg, plus 0.91 kg per cm over 152.4 cm), and that the trainer
// loads and runs without script errors. The lung model itself is illustrative and not tested.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { openPage, closeBrowser, root } from './helpers.mjs';

after(closeBrowser);

function loadFunction(file, name, ...globals) {
    const src = readFileSync(path.join(root, file), 'utf8');
    const start = src.indexOf(`function ${name}(`);
    assert.ok(start >= 0, `${name} not found in ${file}`);
    let depth = 0, i = src.indexOf('{', start);
    for (; i < src.length; i++) {
        if (src[i] === '{') depth++;
        else if (src[i] === '}' && --depth === 0) break;
    }
    return new Function(...globals, `return (${src.slice(start, i + 1)})`);
}

test('ideal body weight', () => {
    const ibw = (sex, height) => loadFunction('index.html', 'calcIBW', 'V')({ sex, set: { height } })();
    assert.equal(ibw('Male', 180), 75);   // 50 + 0.91 x 27.6 = 75.1
    assert.equal(ibw('Female', 160), 52); // 45.5 + 0.91 x 7.6 = 52.4
    assert.equal(ibw('Male', 152.4), 50);
    assert.equal(ibw('Female', 120), 30); // never below 30 kg
});

test('the trainer loads and runs for a few seconds without script errors', async () => {
    const p = await openPage();
    await p.waitForTimeout(3000);
    assert.deepEqual(p.errors, []);
});
