import { bang } from "./assert";

type Draw = (
    ctx: CanvasRenderingContext2D, half_width: number, half_height: number, request_render: () => void,
) => void;

type Wear = "intact" | "dim" | { right: boolean, bottom: boolean, size: number };

function random_wear(): Wear {
    const roll = Math.random();
    if (roll < 0.02) return "dim";
    if (roll >= 0.03) return "intact";
    return {
        right: Math.random() < 0.5,
        bottom: Math.random() < 0.5,
        size: 0.25 + Math.random() * 0.2,
    };
}

// Draw in whole pixels, with (0, 0) at the center of the screen.
export function display(canvas: HTMLCanvasElement, draw: Draw) {
    const ctx = bang(canvas.getContext("2d"));
    const wear: Wear[] = [];
    // Touch events, fading trails and the background can all request the same frame.
    let pending = false;
    function request_render() {
        if (pending) return;
        pending = true;
        requestAnimationFrame(() => {
            pending = false;
            render();
        });
    }

    function render() {
        const width = Math.round(canvas.clientWidth * devicePixelRatio);
        const height = Math.round(canvas.clientHeight * devicePixelRatio);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;

        // Keep the pixels square and let wider screens show more of the scene.
        const pitch = Math.max(2, Math.floor(Math.min(canvas.width / 100, canvas.height / 70)));
        const half_width = Math.ceil(canvas.width / (2 * pitch));
        const half_height = Math.ceil(canvas.height / (2 * pitch));
        ctx.setTransform(pitch, 0, 0, pitch, Math.round(width / 2), Math.round(height / 2));
        ctx.save();
        draw(ctx, half_width, half_height, request_render);
        ctx.restore();

        // Align the gaps to physical pixels so every line stays crisp.
        const gap = Math.max(1, Math.round(pitch * 0.075)) / pitch;
        ctx.fillStyle = "black";
        for (let x = -half_width; x < half_width; x++) {
            ctx.fillRect(x, -half_height, gap, 2 * half_height);
        }
        for (let y = -half_height; y < half_height; y++) {
            ctx.fillRect(-half_width, y, 2 * half_width, gap);
        }

        // Keep the same defects when repainting the panel.
        let i = 0;
        for (let y = -half_height; y < half_height; y++) {
            for (let x = -half_width; x < half_width; x++) {
                const defect = wear[i++] ??= random_wear();
                if (defect === "intact") continue;
                if (defect === "dim") {
                    ctx.fillStyle = "rgb(0 0 0 / 18%)";
                    ctx.fillRect(x, y, 1, 1);
                    continue;
                }

                const corner_x = x + (defect.right ? 1 : gap);
                const corner_y = y + (defect.bottom ? 1 : gap);
                const chip = defect.size * (1 - gap);
                ctx.fillStyle = "black";
                ctx.beginPath();
                ctx.moveTo(corner_x, corner_y);
                ctx.lineTo(corner_x + (defect.right ? -chip : chip), corner_y);
                ctx.lineTo(corner_x, corner_y + (defect.bottom ? -chip : chip));
                ctx.fill();
            }
        }
    }

    function pixel_at(event: PointerEvent) {
        const bounds = canvas.getBoundingClientRect();
        const point = new DOMPoint(
            (event.clientX - bounds.left) * canvas.width / bounds.width,
            (event.clientY - bounds.top) * canvas.height / bounds.height,
        ).matrixTransform(ctx.getTransform().inverse());
        return { x: Math.floor(point.x), y: Math.floor(point.y) };
    }

    window.addEventListener("resize", render);
    render();
    return { request_render, pixel_at };
}
