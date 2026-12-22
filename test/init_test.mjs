// Calls every export that takes a size or count from JS with negative,
// zero, and huge values against the built wasm/ modules.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import assert from "node:assert/strict";

const OK = 0, BAD_SIZE = 1, BAD_COUNT = 2;
const INT_MAX = 2147483647, INT_MIN = -2147483648;

async function load(name) {
    const path = fileURLToPath(new URL(`../wasm/${name}.wasm`, import.meta.url));
    const { instance } = await WebAssembly.instantiate(readFileSync(path));
    return instance.exports;
}

function sizeCases(init) {
    for (const [wd, ht] of [[-1, 64], [64, -1], [INT_MIN, INT_MIN], [-5, -5]]) {
        assert.equal(init(wd, ht), BAD_SIZE, `negative size ${wd}x${ht}`);
    }
    for (const [wd, ht] of [[0, 64], [64, 0], [0, 0]]) {
        assert.equal(init(wd, ht), BAD_SIZE, `zero size ${wd}x${ht}`);
    }
    for (const [wd, ht] of [[INT_MAX, INT_MAX], [100000, 100000], [INT_MAX, 1]]) {
        assert.equal(init(wd, ht), OK, `huge size ${wd}x${ht} clamps`);
    }
    assert.equal(init(1, 1), OK, "smallest size");
}

const tests = {
    async boids() {
        const m = await load("boids");
        sizeCases((wd, ht) => m.boids_init(10, wd, ht));
        assert.equal(m.boids_init(-1, 64, 64), BAD_COUNT);
        assert.equal(m.boids_init(INT_MIN, 64, 64), BAD_COUNT);
        assert.equal(m.boids_init(0, 64, 64), OK);
        assert.equal(m.boids_init(INT_MAX, 64, 64), OK);
        assert.equal(m.boids_set_count(-1), BAD_COUNT);
        assert.equal(m.boids_set_count(0), OK);
        assert.equal(m.boids_set_count(INT_MAX), OK);
        assert.equal(m.boids_init(-3, -3, -3), BAD_SIZE);
        m.boids_step(2);
        m.boids_pixels();
    },
    async langton() {
        const m = await load("langton");
        sizeCases((wd, ht) => m.langton_init(3, wd, ht));
        assert.equal(m.langton_init(-1, 64, 64), BAD_COUNT);
        assert.equal(m.langton_init(0, 64, 64), OK);
        assert.equal(m.langton_init(INT_MAX, 64, 64), OK);
        assert.equal(m.langton_init(3, -64, -64), BAD_SIZE);
        m.langton_step(100);
        m.langton_pixels();
    },
    async oscillators() {
        const m = await load("oscillators");
        sizeCases((wd, ht) => m.osc_init(wd, ht));
        assert.equal(m.osc_init(32, 32), OK);
        assert.equal(m.osc_init(-32, -32), BAD_SIZE);
        m.osc_step(2);
        m.osc_pixels();
    },
    async sandpile() {
        const m = await load("sandpile");
        sizeCases((wd, ht) => m.sandpile_init(wd, ht));
        assert.equal(m.sandpile_init(16, 16), OK);
        for (let i = 0; i < 100; i++) m.sandpile_drop_center();
        assert.equal(m.sandpile_init(-16, 16), BAD_SIZE);
        assert.equal(m.sandpile_total_grains(), 100, "refused init left the grid alone");
        m.sandpile_step(10);
        m.sandpile_pixels();
    },
};

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
    try {
        await run();
        console.log(`  ok    ${name}`);
    } catch (err) {
        failed++;
        console.log(`  FAIL  ${name}: ${err.message}`);
    }
}
process.exit(failed === 0 ? 0 : 1);
