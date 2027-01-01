// What the fingers do. Each finger is {x, y} in the page
export async function createFingers(page) {
    const session = await page.context().newCDPSession(page);
    const send = (type, points) => session.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(({ x, y }, id) => ({ x, y, id })) });
    const between = (a, b, t) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    return {
        send,
        async tap(point) {
            await send('touchStart', [point]);
            await send('touchEnd', []);
        },
        async hold(point) {
            await send('touchStart', [point]);
            await page.waitForTimeout(650);
            await send('touchEnd', []);
        },
        // `from` and `to` have a point for each finger
        async drag(from, to, steps = 8) {
            await send('touchStart', from);
            for (let i = 1; i <= steps; ++i) await send('touchMove', from.map((point, finger) => between(point, to[finger], i / steps)));
            await send('touchEnd', []);
        },
    };
}
