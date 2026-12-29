import "./offensive";

import {
    animation_duration_ms, animation_player, happy_animation, pet_animation,
    sad_then_angry_animation, waiting_animation,
} from "./animation";
import { assert, bang } from "./assert";
import { building, draw_build, start_build } from "./building";
import { display } from "./display";
import { animate_pet_me, draw_pet_me } from "./lettering";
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
const play = animation_player(params);
const debug = params.has("debug") || !play;
const debug_arrows = new Set<Pet>();
let reacting_until = 0;

function ask_question() {
    const frames = waiting_animation();
    ask(animation_duration_ms(frames));
    return frames;
}

function cargo_build(pet: Pet) {
    start_build(render);
    return pet_animation(pet);
}

const reactions = [ask_question, cargo_build];

function show_pet(pet: Pet) {
    // Let the current reaction or answer animation finish before starting another.
    if (!awaiting_answer() && !building() && performance.now() >= reacting_until) {
        const react = Math.random() < reaction_probability
            ? reactions[Math.floor(Math.random() * reactions.length)]
            : pet_animation;
        const frames = react(pet);
        void play?.(frames);
    }
    if (!debug) return;
    debug_arrows.add(pet);
    setTimeout(() => {
        debug_arrows.delete(pet);
        render();
    }, 500);
}

function draw_arrow(ctx: CanvasRenderingContext2D, { from, to }: Pet) {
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
const { render, pixel_at } = display(canvas, (ctx, half_width, half_height) => {
    ctx.fillStyle = "black";
    ctx.fillRect(-half_width, -half_height, 2 * half_width, 2 * half_height);
    life.resize(half_width, half_height);
    life.draw_background(ctx);

    ctx.fillStyle = "#d4d4d4";
    for (const [y, row] of ferris.entries()) {
        for (let x = 0; x < row.length; x++) {
            if (row[x] === "#") ctx.fillRect(left + x, top + y, 1, 1);
        }
    }

    for (const pet of debug_arrows) draw_arrow(ctx, pet);

    if (!draw_question(ctx) && !draw_build(ctx, half_width)) {
        ctx.translate(-35, -27);
        draw_pet_me(ctx);
    }
});

const on_active_change = animate_pet_me(render);
interact(canvas, life, pixel_at, render, on_active_change, (x, y) => {
    const answer = take_answer(x, y);
    if (!answer) return detect_pets(on_crab, show_pet);

    const frames = answer === "no" ? happy_animation() : sad_then_angry_animation();
    reacting_until = performance.now() + animation_duration_ms(frames);
    void play?.(frames);
    render();
});
