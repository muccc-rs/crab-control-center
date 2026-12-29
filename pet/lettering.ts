import { assert } from "./assert";
import { center_small } from "./small_text";

export function draw_backtrace(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = "#f8f8f2";
    center_small(ctx, "run with", -34);
    ctx.fillStyle = "#ffb640";
    center_small(ctx, "`RUST_BACKTRACE=1`", -28);
    ctx.fillStyle = "#f8f8f2";
    center_small(ctx, "environment variable", -21);
    center_small(ctx, "to display a backtrace", -14);
}

// panic!()
const panic = [
    ".... .... .... # .... # ..# #..",
    ".... .... .... . .... # .#. .#.",
    "###. .##. ###. # .### # #.. ..#",
    "#..# ...# #..# # #... # #.. ..#",
    "#..# .### #..# # #... # #.. ..#",
    "#..# #..# #..# # #... . .#. .#.",
    "###. .### #..# # .### # ..# #..",
    "#... .... .... . .... . ... ...",
    "#... .... .... . .... . ... ...",
];

export function draw_panic(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = "#ff3600";
    for (const [y, row] of panic.entries()) {
        for (let x = 0; x < row.length; x++) {
            if (row[x] === "#") ctx.fillRect(2 * x - row.length, 2 * y - 29, 2, 2);
        }
    }
}

type Point = [number, number];

// Each bitmap cell is 3×3 display pixels. The dot moves one display pixel at a time.
const trace: Point[] = [];
function stroke(left: number, ...points: Point[]) {
    const centers = points.map(([x, y]): Point => [3 * (left + x), 3 * y]);
    let [x, y] = centers[0];
    trace.push([x, y]);
    for (const [end_x, end_y] of centers.slice(1)) {
        const dx = end_x - x;
        const dy = end_y - y;
        assert(dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy));
        while (x !== end_x || y !== end_y) {
            x += Math.sign(dx);
            y += Math.sign(dy);
            trace.push([x, y]);
        }
    }
}

function letter_e(left: number) {
    stroke(left, [2, 0], [0, 0], [0, 4], [2, 4]);
    stroke(left, [0, 2], [1, 2]);
}

stroke(0, [0, 4], [0, 0], [2, 0], [3, 1], [2, 2], [0, 2]);
letter_e(5);
stroke(9, [0, 0], [2, 0]);
stroke(9, [1, 0], [1, 4]);

stroke(15, [0, 4], [0, 0], [2, 2], [4, 0], [4, 4]);
letter_e(21);

// Only stamp whole cells so diagonal strokes keep their stair steps.
const cells = trace.filter(([x, y]) => x % 3 === 0 && y % 3 === 0);

let dot: Point | undefined;
let opacity = 1;

export function animate_pet_me(render: () => void, on_idle: () => void) {
    let timer = setTimeout(advance, 3_000);
    let frame = 0;

    function advance(index = 0) {
        dot = trace[index];
        render();
        timer = dot ? setTimeout(() => advance(index + 1), 25) : setTimeout(advance, 20_000);
    }

    function fade(target: 0 | 1) {
        cancelAnimationFrame(frame);
        const start = performance.now();
        const from = opacity;
        function update() {
            const change = (performance.now() - start) / 500;
            opacity = target === 0 ? Math.max(0, from - change) : Math.min(1, from + change);
            render();
            if (opacity !== target) frame = requestAnimationFrame(update);
        }
        if (opacity !== target) frame = requestAnimationFrame(update);
    }

    return (active: boolean) => {
        clearTimeout(timer);
        if (active) {
            fade(0);
        } else {
            timer = setTimeout(() => {
                on_idle();
                dot = undefined;
                fade(1);
                timer = setTimeout(advance, 3_000);
            }, 30_000);
        }
    };
}

export function draw_pet_me(ctx: CanvasRenderingContext2D) {
    if (opacity === 0) return;
    ctx.globalAlpha = opacity;
    ctx.fillStyle = "#00f";
    // Fill overlapping stamps together so the joins fade at the same rate.
    ctx.beginPath();
    for (const [x, y] of cells) {
        ctx.rect(x - 1, y - 1, 3, 3);
    }
    ctx.fill();
    if (dot) {
        const [x, y] = dot;
        ctx.fillStyle = "#f00";
        ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalAlpha = 1;
}
