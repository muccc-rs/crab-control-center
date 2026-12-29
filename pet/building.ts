import { bang } from "./assert";

const tick_ms = 40;
const fade_ms = 1_000;
const duration_ms = 5_000 + fade_ms;
let expires_at = 0;

export function building() {
    return performance.now() < expires_at;
}

export function start_build(render: () => void) {
    const end = performance.now() + duration_ms;
    expires_at = end;
    // The background's 160 ms refresh is too slow for the counter.
    const timer = setInterval(() => {
        if (performance.now() >= end) clearInterval(timer);
        render();
    }, tick_ms);
}

// Three pixels per character leave room for the bar even on a 100-column panel.
const glyphs: Record<string, string[]> = {
    B: ["##.", "#.#", "##.", "#.#", "##."],
    u: ["...", "#.#", "#.#", "#.#", ".##"],
    i: [".#.", "...", ".#.", ".#.", ".#."],
    l: [".#.", ".#.", ".#.", ".#.", "..#"],
    d: ["..#", "..#", ".##", "#.#", ".##"],
    n: ["...", "##.", "#.#", "#.#", "#.#"],
    g: ["...", ".##", "#.#", ".##", "..#", "##."],
    "[": ["##", "#.", "#.", "#.", "##"],
    "]": ["##", ".#", ".#", ".#", "##"],
    "=": ["...", "###", "...", "###", "..."],
    ">": ["#..", ".#.", "..#", ".#.", "#.."],
    "/": ["..#", "..#", ".#.", "#..", "#.."],
    0: ["###", "#.#", "#.#", "#.#", "###"],
    1: [".#.", "##.", ".#.", ".#.", "###"],
    2: ["##.", "..#", ".#.", "#..", "###"],
    3: ["##.", "..#", ".#.", "..#", "##."],
    4: ["#.#", "#.#", "###", "..#", "..#"],
    5: ["###", "#..", "##.", "..#", "##."],
    6: [".##", "#..", "###", "#.#", "###"],
    7: ["###", "..#", ".#.", ".#.", ".#."],
    8: ["###", "#.#", "###", "#.#", "###"],
    9: ["###", "#.#", "###", "..#", "##."],
};

export function draw_build(ctx: CanvasRenderingContext2D, half_width: number) {
    const remaining = expires_at - performance.now();
    if (remaining <= 0) return false;
    const elapsed = duration_ms - remaining;
    const done = 3109 + Math.floor(elapsed / tick_ms);
    const total = 6347;

    const label = "Building";
    const counter = `${done}/${total}`;
    // Allow three pixels per bracket and two extra pixels on either side of the bar.
    const fixed_width = (label.length + counter.length) * 4 + 2 * 3 + 2 * 2;
    const available = Math.floor((2 * half_width - fixed_width) / 4);
    const columns = Math.max(5, Math.min(16, available));
    const filled = Math.round((columns - 1) * done / total);
    let left = -fixed_width / 2 - 2 * columns;
    function write(text: string) {
        for (const char of text) {
            const rows = bang(glyphs[char]);
            for (const [y, row] of rows.entries()) {
                for (let x = 0; x < row.length; x++) {
                    if (row[x] === "#") ctx.fillRect(left + x, y - 23, 1, 1);
                }
            }
            left += rows[0].length + 1;
        }
    }

    ctx.save();
    ctx.globalAlpha = Math.min(1, remaining / fade_ms);
    ctx.fillStyle = "#83bfb0";
    write(label);
    left += 2;
    ctx.fillStyle = "#f8f8f2";
    write("[" + "=".repeat(filled) + ">");
    left += 4 * (columns - filled - 1);
    write("]");
    left += 2;
    write(counter);
    ctx.restore();
    return true;
}
