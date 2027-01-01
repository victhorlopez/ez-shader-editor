/**
 * How often something that never stops is drawn: BEST times per second, and less only while the browser can not draw the page fast
 * enough. It goes down quickly and comes back slowly, so it does not jump between both.
 */
const BEST = 15;
const LEAST = 5;
const SLOW = 40; // milliseconds of a frame. A screen of 30 Hz has 33, and it is not slow
const FAST = 35;
const PERIOD = 1000; // milliseconds between two decisions
const PAUSE = 500; // a longer frame is a page that was hidden, or a shader that compiles

export class Pace {
    rate = BEST;
    #last_frame = null;
    #last_step = -Infinity;
    #time = 0; // of the frames since the last decision
    #frames = 0;

    // Called on each frame. Returns if it has to be drawn in this one
    step(now) {
        const time = this.#last_frame === null ? 0 : now - this.#last_frame;
        this.#last_frame = now;
        if (time > 0 && time < PAUSE) {
            this.#time += time;
            ++this.#frames;
        }
        if (this.#time >= PERIOD) {
            const average = this.#time / this.#frames;
            if (average > SLOW) this.rate = Math.max(LEAST, this.rate / 2);
            else if (average < FAST) this.rate = Math.min(BEST, this.rate + 1);
            this.#time = this.#frames = 0;
        }
        // half a frame before is closer than the next one
        if (now - this.#last_step < 1000 / this.rate - Math.min(time, PAUSE) / 2) return false;
        this.#last_step = now;
        return true;
    }
}
