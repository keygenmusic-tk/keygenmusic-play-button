import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

test('inlined mediaSession artwork matches images/128.png', () => {
    const source = readFileSync(new URL('../src/offscreen/artwork.js', import.meta.url), 'utf8');
    const inlined = source.match(/'data:image\/png;base64,([^']+)'/)?.[1];
    assert.ok(inlined, 'ARTWORK_128 data URL not found in artwork.js');
    const expected = readFileSync(new URL('../src/images/128.png', import.meta.url)).toString('base64');
    assert.equal(inlined, expected, 'artwork.js is stale: regenerate it from images/128.png');
});
