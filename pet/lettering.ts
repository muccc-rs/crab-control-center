import { assert } from "./assert";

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

function wait(ms: number) {
    return new Promise<void>(resolve => setTimeout(resolve, ms));
}

export async function animate_pet_me(render: () => void) {
    await wait(3_000);
    while (true) {
        for (const point of trace) {
            dot = point;
            render();
            await wait(25);
        }
        dot = undefined;
        render();
        await wait(20_000);
    }
}

export function draw_pet_me(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = "#00f";
    for (const [x, y] of cells) {
        ctx.fillRect(x - 1, y - 1, 3, 3);
    }
    if (dot) {
        const [x, y] = dot;
        ctx.fillStyle = "#f00";
        ctx.fillRect(x, y, 1, 1);
    }
}
