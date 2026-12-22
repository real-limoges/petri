let wasm, memory;
let simW, simH;

export async function init() {
    const resp = await fetch('/vendor/petri/wasm/oscillators.wasm');
    const bytes = await resp.arrayBuffer();
    const { instance } = await WebAssembly.instantiate(bytes);
    wasm = instance.exports;
    memory = wasm.memory;
}

const REFUSALS = { 1: "width and height must be at least 1" };

export function start(width, height) {
    const code = wasm.osc_init(width, height);
    if (code !== 0) {
        throw new Error(`osc_init(${width}, ${height}) refused (code ${code}): ${REFUSALS[code] ?? "unknown refusal"}`);
    }
    simW = width; simH = height;
}
export function step(n) { wasm.osc_step(n); }
export function setCoupling(k) { wasm.osc_set_coupling(k); }

export function getPixels() {
    const ptr = wasm.osc_pixels();
    return new Uint8Array(memory.buffer, ptr, simW * simH);
}
