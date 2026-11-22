// Tuning constants shared by the simulation, the renderer and the tools.

export const TAU = Math.PI * 2;

// physics (world units; the view is 360 units tall)
export const G = 1900;        // gravity
export const JV = 640;        // jump velocity
export const DJV = 600;       // double jump velocity
export const SPRING = 1000;   // spring launch velocity
export const SAVE_V = 1300;   // bubble save launch velocity
export const PW = 24, PH = 48; // weasel hitbox
export const STEP_UP = 12;    // lips up to this high are stepped over, not walls
export const UPM = 32;        // world units per metre
export const STEP = 1 / 120;  // fixed simulation step
export const COYOTE = .12;    // jump still allowed this long after running off an edge
export const LAND_GRACE = .16; // a tap this close to landing becomes a jump on landing

export const START_X = 80;
export const BIOME_LEN = 5200;

// Speed climbs quickly at first and then levels off towards TOP_SPEED, so it
// keeps getting faster without ever outrunning what a person can react to.
export const BASE_SPEED = 235, TOP_SPEED = 405, SPEED_K = 26000;
export const speedAt = d => BASE_SPEED + (TOP_SPEED - BASE_SPEED) * (1 - Math.exp(-Math.max(0, d) / SPEED_K));

// how far below the last ground the weasel can fall before a bubble catches it / the run ends
export const SAVE_DEPTH = 120, DEATH_DEPTH = 230;

// the reference view (the canvas scales so at least this much is visible)
export const VIEW_W = 560, VIEW_H = 360;
