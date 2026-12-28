import { assert } from "./assert";
import type { Pet } from "./pet";

// Each frame replaces all 13 channels in crab-httpapi's Channels.
const neutral = {
    bottom_front: true,
    bottom_back: true,
    spikes_left: true,
    spikes_mid: true,
    spikes_right: true,
    eyes: true,
    pupil_top: true,
    pupil_down: false,
    mouth_mid: true,
    mouth_top: false,
    mouth_bottom: false,
    right_claw: true,
    left_claw: true,
};

const blink = { pupil_top: false, pupil_down: true };
const smile = { mouth_bottom: true };

function frame(duration_ms: number, changes: Partial<typeof neutral>) {
    return { duration_ms, channels: { ...neutral, ...changes } };
}

// The outline is normally lit. Pass a shadow across it, letting each
// segment light back up just after its neighbor goes dark.
function across() {
    return [
        frame(100, { left_claw: false }),
        frame(150, { left_claw: false, spikes_left: false }),
        frame(100, { spikes_left: false, spikes_mid: false }),
        frame(100, { spikes_mid: false, ...blink }),
        frame(100, { spikes_mid: false, spikes_right: false, ...blink }),
        frame(100, { spikes_right: false }),
        frame(150, { spikes_right: false, right_claw: false }),
        frame(100, { right_claw: false }),
    ];
}

function down() {
    const bottom = { bottom_front: false, bottom_back: false };
    return [
        frame(100, { spikes_mid: false, spikes_left: false }),
        frame(100, { spikes_left: false, spikes_mid: false, spikes_right: false }),
        frame(100, { spikes_right: false, ...blink }),
        frame(100, { ...blink, mouth_mid: false }),
        frame(100, { mouth_mid: false, bottom_front: false }),
        frame(150, bottom),
        frame(100, { ...bottom, left_claw: false }),
        frame(150, { left_claw: false, right_claw: false }),
        frame(100, { right_claw: false }),
    ];
}

export function pet_animation({ from, to }: Pet) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const wave = horizontal ? across() : down();
    if ((horizontal ? dx : dy) < 0) wave.reverse();

    // Let a small curved smile open into the controller's Happy expression.
    return [
        ...wave,
        frame(250, { ...smile, mouth_mid: false }),
        frame(850, smile),
        frame(200, { ...smile, ...blink }),
        frame(1500, smile),
    ];
}

export function animation_player(params: URLSearchParams) {
    const controller = params.get("controller");
    if (!controller) return;
    const token = params.get("token");
    assert(token !== null && token.trim() !== "", "Missing animation token for controller");
    const address = controller.includes("://") ? controller : `http://${controller}`;
    const endpoint = new URL("/crab/animation", address);

    return async (pet: Pet) => {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token, frames: pet_animation(pet) }),
            redirect: "error",
        });
        if (!response.ok) throw new Error(`Animation request failed with HTTP ${response.status}`);
    };
}
