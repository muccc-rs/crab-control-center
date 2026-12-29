type Point = { x: number, y: number };
type Sample = Point & { time: number };
export type Pet = { from: Point, to: Point };

// Distances are in display pixels (the shell is about 36 pixels wide).
const min_distance = 12;
const min_speed = 15; // pixels per second
const max_speed = 300;

// One detector per pointer. Feed it every pixel along the stroke, including gaps.
export function detect_pets(
    on_crab: (x: number, y: number) => boolean,
    on_pet: (pet: Pet) => void,
    on_touch: (x: number, y: number, time: number) => void,
) {
    const samples: Sample[] = [];
    let direction: Point | undefined;

    return (x: number, y: number, time: number) => {
        if (!on_crab(x, y)) {
            samples.length = 0;
            direction = undefined;
            return;
        }
        on_touch(x, y, time);

        // Allow a little curvature, but don't accumulate distance by scribbling.
        const from = samples.findLast(p => Math.hypot(x - p.x, y - p.y) >= min_distance);
        samples.push({ x, y, time });
        if (samples.length > 16) samples.shift();
        if (!from) return;

        const dx = x - from.x;
        const dy = y - from.y;
        const elapsed = time - from.time;
        if (elapsed <= 0) return;
        const speed = 1000 * Math.hypot(dx, dy) / elapsed;
        if (speed < min_speed || speed > max_speed) return;

        // Count a return stroke without requiring the finger to lift.
        if (direction && dx * direction.x + dy * direction.y > 0) return;
        direction = { x: dx, y: dy };
        on_pet({ from, to: { x, y } });
    };
}
