import { bang } from "./assert";

const one_in = 5; // Testing frequency. Use 50 for the kiosk.
const fade_ms = 2_000;
let expires_at = 0;

export function maybe_ask() {
    const now = performance.now();
    if (now >= expires_at && Math.random() < 1 / one_in) {
        expires_at = now + 8_000 + fade_ms;
    }
}

// Five by seven lettering keeps the whole question on one line.
const glyphs: Record<string, string[]> = {
    D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
    E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
    I: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "#####"],
    K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
    N: ["#...#", "##..#", "##..#", "#.#.#", "#..##", "#..##", "#...#"],
    O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
    T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
    U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
    Y: ["#...#", "#...#", ".#.#.", "..#..", "..#..", "..#..", "..#.."],
    "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
};

function lettering(text: string, center: number, top: number) {
    const path = new Path2D();
    const width = [...text].reduce((sum, letter) => sum + (letter === " " ? 3 : 6), 0) - 1;
    let left = center - Math.floor(width / 2);
    for (const letter of text) {
        if (letter === " ") {
            left += 3;
            continue;
        }
        for (const [y, row] of bang(glyphs[letter]).entries()) {
            for (let x = 0; x < row.length; x++) {
                if (row[x] === "#") path.rect(left + x, top + y, 1, 1);
            }
        }
        left += 6;
    }
    return { path, width };
}

const question = lettering("DO YOU USE TOKIO?", 0, -32);
const top = -20;
const height = 7 + 2;

function button(answer: "yes" | "no", center: number) {
    const { path, width: text_width } = lettering(answer.toUpperCase(), center, top + 1);
    const width = text_width + 2;
    const left = center - Math.floor(width / 2);
    // Cut the letters out of the yellow button so the whole thing fades together.
    path.rect(left, top + 1, width, height - 2);
    path.rect(left + 1, top, width - 2, 1);
    path.rect(left + 1, top + height - 1, width - 2, 1);
    return { answer, left, width, path };
}

const buttons = [button("yes", -19), button("no", 18)];

export function take_answer(x: number, y: number) {
    if (performance.now() >= expires_at || y < top || y >= top + height) return;
    for (const { answer, left, width } of buttons) {
        if (x >= left && x < left + width) {
            expires_at = 0;
            return answer;
        }
    }
}

export function draw_question(ctx: CanvasRenderingContext2D) {
    const remaining = expires_at - performance.now();
    if (remaining <= 0) return false;
    ctx.save();
    ctx.globalAlpha = Math.min(1, remaining / fade_ms);
    ctx.fillStyle = "#2674ff";
    ctx.fill(question.path);
    ctx.fillStyle = "#ff0";
    for (const { path } of buttons) ctx.fill(path, "evenodd");
    ctx.restore();
    return true;
}
