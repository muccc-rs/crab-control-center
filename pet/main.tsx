import "./offensive";

import {
    animation_duration_ms, animation_player, death_animation, happy_animation, panic_animation, pet_wave,
    sad_then_angry_animation, waiting_animation,
} from "./animation";
import { assert, bang } from "./assert";
import { building, draw_build, start_build } from "./building";
import { display } from "./display";
import { arrow_ms, draw_feedback, flash_crab, send_arrow, trace_touch } from "./feedback";
import { animate_pet_me, draw_backtrace, draw_panic, draw_pet_me } from "./lettering";
import { interact, Life } from "./life";
import { detect_pets, type Pet } from "./pet";
import { ask, awaiting_answer, draw_question, take_answer } from "./question";

// One character per display pixel. The two sides are deliberately a little uneven.
const ferris = [
    "                        ###                          ",
    "                  ##    ####   ##                    ",
    "                 ####  ###### ####                   ",
    "                 ##################                  ",
    "             ## #################### ##              ",
    "            #### ################### ###             ",
    "            #############################            ",
    "            #############################            ",
    "         ##  ############################ ##         ",
    "        #####################################        ",
    "        #####################################        ",
    "        ####################################         ",
    "         ##################################          ",
    "          ##################################         ",
    "         ###################################         ",
    "        #####################################        ",
    "     ############################################    ",
    "   ###############################################   ",
    "  ########################################### #####  ",
    " #####  #####################################  ##### ",
    "#####  ### ############################### ###  #####",
    "####   ## #### ###                 ### #### ##   ####",
    "####   ## ###  ###                 ###  ###  #   ####",
    "#####  #  ##   ###                ####   ##  #  #####",
    "#######   ##   ##                  ###   ##   #######",
    "########  #    ##                   ##   #  #########",
    "##########     #                    #     ###########",
    " ###########                             ########### ",
    " ###########                             ########### ",
    " ############                            #### ###### ",
    " ###### #####                            ###   ####  ",
    " #####   ####                            ###   ####  ",
    "  ####   ###                              ##   ###   ",
    "   ####   ##                               #  ###    ",
    "    ####  #                                  ###     ",
    "      ###                                   ##       ",
    "        ##                                           ",
];

const left = -Math.floor(ferris[0].length / 2);
const top = -7;
const shell = new Path2D();
for (const [y, row] of ferris.entries()) {
    for (let x = 0; x < row.length; x++) {
        if (row[x] === "#") shell.rect(left + x, top + y, 1, 1);
    }
}

function on_crab(x: number, y: number) {
    return ferris[y - top]?.[x - left] === "#";
}

function reaction_frequency(params: URLSearchParams) {
    const value = params.get("r_freq") ?? "1/20";
    const fraction = /^(\d+)\/(\d+)$/.exec(value);
    const probability = fraction ? Number(fraction[1]) / Number(fraction[2]) : Number(value);
    assert(value.trim() !== "" && probability >= 0 && probability <= 1,
        "Expected r_freq between 0 and 1, e.g. 1/20 or 0.05");
    return probability;
}

const params = new URLSearchParams(location.search);
const reaction_probability = reaction_frequency(params);
const test_reactions = params.has("r_test");
const play = animation_player(params);
const debug = params.has("debug") || !play;
const debug_arrows = new Set<Pet>();
let reacting_until = 0;
let overlay = { draw: draw_panic, until: 0 };
let first_pet = true;

function pet_animation(pet: Pet, guide: boolean) {
    const wave = pet_wave(pet, guide ? arrow_ms : 0);
    if (guide) {
        send_arrow();
        // A new request would replace the lead-in or interrupt the first sweep.
        reacting_until = performance.now() + animation_duration_ms(wave);
    }
    return [...wave, ...happy_animation()];
}

function ask_question() {
    const frames = waiting_animation();
    ask(animation_duration_ms(frames));
    return frames;
}

function cargo_build(pet: Pet) {
    start_build(render);
    return pet_animation(pet, false);
}

function panic() {
    const frames = panic_animation();
    overlay = { draw: draw_panic, until: performance.now() + animation_duration_ms(frames) };
    return frames;
}

function backtrace() {
    overlay = { draw: draw_backtrace, until: performance.now() + 6_000 };
}

function draw_dead_eyes(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = "black";
    for (const x of [-7, 7]) {
        for (let i = -2; i <= 2; i++) {
            ctx.fillRect(x + i, 5 + i, 1, 1);
            ctx.fillRect(x - i, 5 + i, 1, 1);
        }
    }
}

function die() {
    const frames = death_animation();
    overlay = { draw: draw_dead_eyes, until: performance.now() + animation_duration_ms(frames) };
    return frames;
}

const reactions = [ask_question, cargo_build, panic, backtrace, die];
let next_test_reaction = reactions.length - 1;

function react(pet: Pet) {
    if (test_reactions) {
        const reaction = reactions[next_test_reaction];
        next_test_reaction = next_test_reaction === 0 ? reactions.length - 1 : next_test_reaction - 1;
        return reaction(pet);
    }

    // Reserve the first pet after idle for the arrow and LED wave.
    return !first_pet && Math.random() < reaction_probability
        ? reactions[Math.floor(Math.random() * reactions.length)](pet)
        : pet_animation(pet, first_pet);
}

function show_pet(pet: Pet) {
    flash_crab();
    // Let the current reaction or answer animation finish before starting another.
    if (!awaiting_answer() && !building() && performance.now() >= Math.max(reacting_until, overlay.until)) {
        const frames = react(pet);
        first_pet = false;
        if (frames) void play?.(frames);
    }
    if (!debug) return;
    debug_arrows.add(pet);
    setTimeout(() => {
        debug_arrows.delete(pet);
        render();
    }, 500);
}

function draw_debug_arrow(ctx: CanvasRenderingContext2D, { from, to }: Pet) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    ctx.save();
    ctx.translate(to.x + 0.5, to.y + 0.5);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.fillStyle = "#ff3600";
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-4, -3);
    ctx.lineTo(-4, 3);
    ctx.closePath();
    ctx.rect(-4, -0.75, 4 - Math.hypot(dx, dy), 1.5);
    ctx.fill();
    ctx.restore();
}

const canvas = bang(document.querySelector("canvas"));
const life = new Life();
const { request_render: render, pixel_at } = display(canvas, (ctx, half_width, half_height, request_render) => {
    ctx.fillStyle = "black";
    ctx.fillRect(-half_width, -half_height, 2 * half_width, 2 * half_height);
    life.resize(half_width, half_height);
    life.draw_background(ctx);

    ctx.fillStyle = "#d4d4d4";
    ctx.fill(shell);
    const guiding = draw_feedback(ctx, shell, half_width, half_height, request_render);

    for (const pet of debug_arrows) draw_debug_arrow(ctx, pet);

    if (guiding || draw_question(ctx) || draw_build(ctx, half_width)) return;
    if (performance.now() < overlay.until) {
        overlay.draw(ctx);
    } else {
        ctx.translate(-35, -27);
        draw_pet_me(ctx);
    }
});

const on_active_change = animate_pet_me(render, () => { first_pet = true; });
interact(canvas, life, pixel_at, render, on_active_change, (x, y) => {
    const answer = take_answer(x, y);
    if (!answer) return detect_pets(on_crab, show_pet, trace_touch);

    const frames = answer === "no" ? happy_animation() : sad_then_angry_animation();
    reacting_until = performance.now() + animation_duration_ms(frames);
    void play?.(frames);
    render();
});
