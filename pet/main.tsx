import "./offensive";

import { bang } from "./assert";
import { display } from "./display";
import { animate_pet_me, draw_pet_me } from "./lettering";
import { interact, Life } from "./life";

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

const canvas = bang(document.querySelector("canvas"));
const life = new Life();
const { render, pixel_at } = display(canvas, (ctx, half_width, half_height) => {
    ctx.fillStyle = "black";
    ctx.fillRect(-half_width, -half_height, 2 * half_width, 2 * half_height);
    life.resize(half_width, half_height);
    life.draw_background(ctx);

    const left = -Math.floor(ferris[0].length / 2);
    const top = -7;
    ctx.fillStyle = "#d4d4d4";
    for (const [y, row] of ferris.entries()) {
        for (let x = 0; x < row.length; x++) {
            if (row[x] === "#") ctx.fillRect(left + x, top + y, 1, 1);
        }
    }

    ctx.translate(-35, -27);
    draw_pet_me(ctx);
});

const on_active_change = animate_pet_me(render);
interact(canvas, life, pixel_at, render, on_active_change);
