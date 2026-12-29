function color(hue: number) {
    // Set the final perceptual lightness directly so all hues stay equally muted.
    return `oklch(22% 0.037 ${hue})`;
}

function wrap(index: number, size: number) {
    return ((index % size) + size) % size;
}

export class Life {
    // An empty string is a dead cell. Live cells store their color.
    private rows: string[][] = [];
    private half_width = 0;
    private half_height = 0;

    resize(half_width: number, half_height: number) {
        if (half_width === this.half_width && half_height === this.half_height) return;

        // Keep the existing cells anchored to the center of the display.
        this.rows = Array.from({ length: 2 * half_height }, (_, y) => {
            const row = this.rows[y - half_height + this.half_height];
            return Array.from({ length: 2 * half_width }, (_, x) => {
                const existing = row?.[x - half_width + this.half_width];
                return existing ?? (Math.random() < 0.16 ? color(Math.random() * 360) : "");
            });
        });
        this.half_width = half_width;
        this.half_height = half_height;
    }

    step() {
        this.rows = this.rows.map((row, y) => {
            const above = this.rows[wrap(y - 1, this.rows.length)];
            const below = this.rows[wrap(y + 1, this.rows.length)];
            return row.map((cell, x) => {
                const left = wrap(x - 1, row.length);
                const right = wrap(x + 1, row.length);
                const neighbors = [
                    above[left], above[x], above[right],
                    row[left],             row[right],
                    below[left], below[x], below[right],
                ].filter(Boolean);

                if (neighbors.length === 3) return cell || neighbors[Math.floor(Math.random() * 3)];
                return neighbors.length === 2 ? cell : "";
            });
        });
    }

    paint(x: number, y: number, ink: string) {
        if (!this.half_width || !this.half_height) return;
        x += this.half_width;
        y += this.half_height;
        for (let j = y - 1; j <= y + 1; j++) {
            const row = this.rows[wrap(j, this.rows.length)];
            for (let i = x - 1; i <= x + 1; i++) {
                if (Math.random() < 0.5) row[wrap(i, row.length)] = ink;
            }
        }
    }

    draw_background(ctx: CanvasRenderingContext2D) {
        for (const [y, row] of this.rows.entries()) {
            for (const [x, cell] of row.entries()) {
                if (!cell) continue;
                ctx.fillStyle = cell;
                ctx.fillRect(x - this.half_width, y - this.half_height, 1, 1);
            }
        }
    }
}

type Point = { x: number, y: number };
type Sample = (x: number, y: number, time: number) => void;

export function interact(
    canvas: HTMLCanvasElement,
    life: Life,
    pixel_at: (event: PointerEvent) => Point,
    render: () => void,
    on_active_change: (active: boolean) => void,
    start_stroke: (x: number, y: number) => Sample | undefined,
) {
    const strokes = new Map<number, Point & {
        ink: string,
        time: number,
        sample: Sample,
    }>();
    let pending = false;
    function request_render() {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
            pending = false;
            render();
        });
    }

    canvas.addEventListener("pointerdown", event => {
        if (event.pointerType === "touch") canvas.style.cursor = "none";
        if (event.button !== 0) return;
        const { x, y } = pixel_at(event);
        const sample = start_stroke(x, y);
        if (!sample) return;
        canvas.setPointerCapture(event.pointerId);
        // Sample the slowly cycling hue (25 degrees per second) once per stroke.
        const ink = color(performance.now() / 1000 * 25);
        if (strokes.size === 0) on_active_change(true);
        strokes.set(event.pointerId, { x, y, ink, time: event.timeStamp, sample });
        sample(x, y, event.timeStamp);
        life.paint(x, y, ink);
        request_render();
    });

    function move(event: PointerEvent) {
        const stroke = strokes.get(event.pointerId);
        if (!stroke) return;
        const { x, y } = pixel_at(event);
        const dx = x - stroke.x;
        const dy = y - stroke.y;
        const steps = Math.max(Math.abs(dx), Math.abs(dy));
        if (steps === 0) return;
        const elapsed = event.timeStamp - stroke.time;
        for (let i = 1; i <= steps; i++) {
            const px = stroke.x + Math.round(dx * i / steps);
            const py = stroke.y + Math.round(dy * i / steps);
            life.paint(px, py, stroke.ink);
            stroke.sample(px, py, stroke.time + elapsed * i / steps);
        }
        stroke.x = x;
        stroke.y = y;
        stroke.time = event.timeStamp;
        request_render();
    }

    function end(event: PointerEvent) {
        if (strokes.delete(event.pointerId) && strokes.size === 0) on_active_change(false);
    }

    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerup", event => {
        move(event);
        end(event);
    });
    canvas.addEventListener("pointercancel", end);
    canvas.addEventListener("lostpointercapture", end);
    canvas.addEventListener("contextmenu", event => event.preventDefault());

    setInterval(() => {
        life.step();
        for (const { x, y, ink } of strokes.values()) life.paint(x, y, ink);
        request_render();
    }, 160);
}
