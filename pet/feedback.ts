const trail_ms = 300;
const flash_ms = 220;
export const arrow_ms = 1800;

let trail: { x: number, y: number, time: number }[] = [];
let flash_start = -Infinity;
let arrow_start = -Infinity;

export function trace_touch(x: number, y: number, time: number) {
    trail.push({ x, y, time });
}

export function flash_crab() {
    flash_start = performance.now();
}

export function send_arrow() {
    arrow_start = performance.now();
}

function draw_arrow(ctx: CanvasRenderingContext2D, half_width: number, half_height: number, progress: number) {
    // Keep the trail aligned with the tape above the right edge of the screen.
    const x = half_width - 6;
    const spacing = 4;
    const tail_dots = 4;
    const steps = Math.ceil(2 * half_height / spacing) + tail_dots;
    // Hold each position, then jump one full dot spacing.
    const step = Math.floor(steps * progress);
    const bottom = half_height - step * spacing;
    ctx.fillStyle = "#ff0";
    ctx.fillRect(x - 1, bottom - 6, 2, 2);
    ctx.fillRect(x - 3, bottom - 4, 2, 2);
    ctx.fillRect(x + 1, bottom - 4, 2, 2);
    ctx.fillRect(x - 5, bottom - 2, 2, 2);
    ctx.fillRect(x + 3, bottom - 2, 2, 2);

    // Light up the last four fixed positions the wedge has passed.
    for (let i = Math.max(0, step - tail_dots); i < step; i++) {
        ctx.fillRect(x - 1, half_height - i * spacing - 2, 2, 2);
    }
}

export function draw_feedback(
    ctx: CanvasRenderingContext2D, shell: Path2D,
    half_width: number, half_height: number, request_render: () => void,
) {
    const now = performance.now();
    const flash = now - flash_start;
    const arrow = now - arrow_start;

    ctx.save();
    ctx.fillStyle = "#fff";
    if (flash < flash_ms) {
        ctx.globalAlpha = Math.min(1, (flash_ms - flash) / 160);
        ctx.fill(shell);
    }
    if (trail.length) {
        // Interpolated samples from different fingers can arrive out of time order.
        trail = trail.filter(sample => now - sample.time < trail_ms);
        ctx.clip(shell);
        for (const { x, y, time } of trail) {
            ctx.globalAlpha = 0.6 * (1 - (now - time) / trail_ms);
            // Nine pixels across, with stepped corners to round off the stroke.
            ctx.fillRect(x - 2, y - 4, 5, 1);
            ctx.fillRect(x - 3, y - 3, 7, 1);
            ctx.fillRect(x - 4, y - 2, 9, 5);
            ctx.fillRect(x - 3, y + 3, 7, 1);
            ctx.fillRect(x - 2, y + 4, 5, 1);
        }
    }
    ctx.restore();

    if (arrow < arrow_ms) draw_arrow(ctx, half_width, half_height, arrow / arrow_ms);
    if (trail.length || flash < flash_ms || arrow < arrow_ms) request_render();
    return arrow < arrow_ms;
}
