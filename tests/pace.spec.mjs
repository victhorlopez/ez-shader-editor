// How often the images of the nodes that move are made: src/editor/pace.js
import { test, expect } from './editor.mjs';
import { Pace } from '../src/editor/pace.js';

test('the images that move are only made less often while the page is slow', async ({ renderer }) => {
    test.skip(renderer !== 'three-nodes', 'it does not depend on the renderer');
    const pace = new Pace();
    let now = 0;
    // Images per second, in the last second of some
    const run = (frame, seconds) => {
        let steps = 0;
        for (const end = now + seconds * 1000; now < end; now += frame) if (pace.step(now) && now >= end - 1000) ++steps;
        return steps;
    };
    expect(run(1000 / 60, 3)).toBeGreaterThanOrEqual(14);
    expect(run(1000 / 30, 3)).toBeGreaterThanOrEqual(14); // a screen of 30 Hz
    expect(run(60, 5)).toBeLessThanOrEqual(6);
    expect(run(1000 / 60, 15)).toBeGreaterThanOrEqual(14);
    now += 60000; // the page was hidden
    expect(run(1000 / 60, 2)).toBeGreaterThanOrEqual(14);
});
