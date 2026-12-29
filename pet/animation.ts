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

const channel_keys = Object.keys(neutral) as (keyof typeof neutral)[];
const look_down = { pupil_top: false, pupil_down: true };
const smile = { mouth_bottom: true };

function frame(duration_ms: number, changes: Partial<typeof neutral>) {
    return { duration_ms, channels: { ...neutral, ...changes } };
}

type Frame = ReturnType<typeof frame>;

export function animation_duration_ms(frames: Frame[]) {
    return frames.reduce((ms, frame) => ms + frame.duration_ms, 0);
}

// Keep a straight mouth for ten seconds, with two blinks and a twitch of each claw.
export function waiting_animation() {
    return [
        frame(1700, {}),
        frame(250, look_down),
        frame(1450, {}),
        frame(150, { left_claw: false }),
        frame(2300, {}),
        frame(300, look_down),
        frame(1550, {}),
        frame(150, { right_claw: false }),
        frame(2150, {}),
    ];
}

// The outline is normally lit. Pass a shadow across it, letting each
// segment light back up just after its neighbor goes dark.
function across() {
    return [
        frame(100, { left_claw: false }),
        frame(150, { left_claw: false, spikes_left: false }),
        frame(100, { spikes_left: false, spikes_mid: false }),
        frame(100, { spikes_mid: false, ...look_down }),
        frame(100, { spikes_mid: false, spikes_right: false, ...look_down }),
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
        frame(100, { spikes_right: false, ...look_down }),
        frame(100, { ...look_down, mouth_mid: false }),
        frame(100, { mouth_mid: false, bottom_front: false }),
        frame(150, bottom),
        frame(100, { ...bottom, left_claw: false }),
        frame(150, { left_claw: false, right_claw: false }),
        frame(100, { right_claw: false }),
    ];
}

export function pet_wave({ from, to }: Pet, lead_ms = 0) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const horizontal = Math.abs(dx) >= Math.abs(dy);
    const wave = horizontal ? across() : down();
    if ((horizontal ? dx : dy) < 0) wave.reverse();

    if (lead_ms > 0) wave.unshift(frame(lead_ms, {}));
    return wave;
}

// Let a small curved smile open into the controller's Happy expression.
export function happy_animation() {
    return [
        frame(250, { ...smile, mouth_mid: false }),
        frame(850, smile),
        frame(200, { ...smile, ...look_down }),
        frame(1500, smile),
    ];
}

// Scramble the whole crab on a rigid clock. Keep six channels lit so the
// pattern jumps around without flashing the entire crab on and off.
export function panic_animation() {
    return Array.from({ length: 30 }, () => {
        const channels = { ...neutral };
        let remaining = 6;
        for (const [i, key] of channel_keys.entries()) {
            channels[key] = Math.random() < remaining / (channel_keys.length - i);
            if (channels[key]) remaining--;
        }
        return frame(100, channels);
    });
}

export function death_animation() {
    const channels = { ...neutral };
    for (const key of channel_keys) channels[key] = false;
    return [frame(6_000, channels)];
}

export function sad_then_angry_animation() {
    const sad = { ...look_down, mouth_mid: false, mouth_top: true };
    const angry = { mouth_top: true };
    const both_dark = { ...angry, left_claw: false, right_claw: false };
    return [
        frame(250, look_down),
        frame(1000, sad),
        frame(550, angry),

        // Snap left, then right. Pause before a quick double snap in unison.
        frame(200, { ...angry, left_claw: false }),
        frame(250, angry),
        frame(200, { ...angry, right_claw: false }),
        frame(500, angry),
        frame(200, both_dark),
        frame(150, angry),
        frame(150, both_dark),
        frame(800, angry),
    ];
}

export function animation_player(params: URLSearchParams) {
    const controller = params.get("controller");
    if (!controller) return;
    const token = params.get("token");
    assert(token !== null && token.trim() !== "", "Missing animation token for controller");
    const address = controller.includes("://") ? controller : `http://${controller}`;
    const endpoint = new URL("/crab/animation", address);

    return async (frames: Frame[]) => {
        const response = await fetch(endpoint, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ token, frames }),
            redirect: "error",
        });
        if (!response.ok) throw new Error(`Animation request failed with HTTP ${response.status}`);
    };
}
