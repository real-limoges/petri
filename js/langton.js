let wasm, memory;
let simW, simH;

export async function init() {
    const resp = await fetch('/vendor/petri/wasm/langton.wasm');
    const bytes = await resp.arrayBuffer();
    const { instance } = await WebAssembly.instantiate(bytes);
    wasm = instance.exports;
    memory = wasm.memory;
}

const REFUSALS = { 1: "width and height must be at least 1", 2: "count must not be negative" };

export function start(count, width, height) {
    const code = wasm.langton_init(count, width, height);
    if (code !== 0) {
        throw new Error(`langton_init(${count}, ${width}, ${height}) refused (code ${code}): ${REFUSALS[code] ?? "unknown refusal"}`);
    }
    simW = width; simH = height;
}
export function step(n) { wasm.langton_step(n); }

export function getPixels() {
    const ptr = wasm.langton_pixels();
    return new Uint8Array(memory.buffer, ptr, simW * simH);
}
