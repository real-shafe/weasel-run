// The eight biomes, in the order you run through them. Eight biomes of
// BIOME_LEN units each is 1300 m before the Meadow comes round again.
// Only data lives here; the drawing is in render/scenery.js and render/terrain.js.

import { BIOME_LEN } from './config.js';

export const BIOMES = [
  { id:'meadow', name:'The Meadow',
    sky:['#3F86DA', '#C4E6FF'], sun:null, clouds:'#FFFFFF', cloudShade:'#DCEBFA', stars:0,
    top:'#7CC74A', topDark:'#4C8F2A', topHi:'#A8E06E', body:'#B39A7A', bodyAlt:'#A38A6B', bodyDark:'#7A6550', line:'#1A110B',
    capH:13, dust:'#EEF3E2', rock:'#B7B0A3', texture:'bricks', grass:'blades',
    deco:['flower', 'flower', 'tuft', 'tuft', 'bush', 'daisy'], cols:['#FF7BA9', '#FFE066', '#FFFFFF', '#B48CFF'],
    critter:'ladybug', ambient:'petals' },

  { id:'maple', name:'Maple Hollow',
    sky:['#4C78B5', '#FFD39A'], sun:{ x:.78, y:.5, r:40, col:'#FFC173', glow:'#FFE2B0' }, clouds:'#FFE7D2', cloudShade:'#F6C9B0', stars:0,
    top:'#B7B04C', topDark:'#7E7629', topHi:'#DCD47C', body:'#8A5A3B', bodyAlt:'#7B4F33', bodyDark:'#573521', line:'#24140B',
    capH:12, dust:'#EBD7AE', rock:'#9C8571', texture:'loam', grass:'blades',
    deco:['pumpkin', 'leafpile', 'redshroom', 'tuft', 'stump', 'leafpile'], cols:['#E8792F', '#D2452E', '#F2B933'],
    critter:'snail', ambient:'leaves' },

  { id:'desert', name:'Sunscorch Desert',
    sky:['#E9864A', '#FFE1A3'], sun:{ x:.72, y:.28, r:44, col:'#FFF4C8', glow:'#FFF4C8' }, clouds:null, stars:0,
    top:'#F7D78E', topDark:'#D9AD5E', topHi:'#FFF0C2', body:'#CF9255', bodyAlt:'#BF8046', bodyDark:'#9A6234', line:'#2E1A0C',
    capH:10, dust:'#F5D9A0', rock:'#C9A27A', texture:'strata', grass:null,
    deco:['cactus', 'rock', 'dry', 'cactus', 'skull', 'barrel'], cols:['#FF6FA8', '#FFE066'],
    critter:'scorpion', ambient:'sand' },

  { id:'coast', name:'Saltspray Coast',
    sky:['#2D97DD', '#DDF5FF'], sun:{ x:.2, y:.2, r:30, col:'#FFFBE0', glow:'#FFFFFF' }, clouds:'#FFFFFF', cloudShade:'#D6EEFA', stars:0,
    top:'#F7E2A6', topDark:'#D2B26A', topHi:'#FFF6D6', body:'#D6A86E', bodyAlt:'#C8975E', bodyDark:'#9E6F3C', line:'#2A1A0E',
    capH:9, dust:'#FFF0CC', rock:'#CBB79A', texture:'sandstone', grass:null,
    deco:['shell', 'starfish', 'beachgrass', 'sandcastle', 'umbrella', 'beachgrass'], cols:['#FF7B6B', '#FFB84D', '#58C4F5', '#FFFFFF'],
    critter:'crab', ambient:'gulls' },

  { id:'frost', name:'Frostpeak Mountains',
    sky:['#5C84B3', '#DDEBF7'], sun:{ x:.8, y:.22, r:24, col:'#FFFFFF', glow:'#F2F7FF' }, clouds:'#F4F8FC', cloudShade:'#D3DFEC', stars:0,
    top:'#F5F9FD', topDark:'#B9CEE2', topHi:'#FFFFFF', body:'#7E8994', bodyAlt:'#6E7884', bodyDark:'#525C67', line:'#18202A',
    capH:12, dust:'#FFFFFF', rock:'#8C97A3', texture:'rocks', grass:'snow',
    deco:['pine', 'pine', 'snowrock', 'snowman', 'pine'], cols:['#FFFFFF'],
    critter:'snowpuff', ambient:'snow' },

  { id:'cinder', name:'Cinder Caldera',
    sky:['#2A1533', '#E5643A'], sun:{ x:.3, y:.6, r:52, col:'#FF9A5A', glow:'#FF7A45' }, clouds:'#5A3344', cloudShade:'#43263A', stars:0,
    top:'#5C4854', topDark:'#3A2A34', topHi:'#7E6874', body:'#3C2F38', bodyAlt:'#33272F', bodyDark:'#211920', line:'#0F0A0D',
    capH:10, dust:'#9A8A92', rock:'#4A3C45', texture:'basalt', grass:'cracks',
    deco:['obsidian', 'vent', 'charstump', 'glowrock', 'obsidian'], cols:['#FF8A3D', '#FFC24D'],
    critter:'newt', ambient:'embers' },

  { id:'glowcap', name:'Glowcap Forest',
    sky:['#1E1943', '#6B4585'], sun:null, moon:true, clouds:null, stars:70,
    top:'#5FBF8F', topDark:'#3A8A66', topHi:'#9BF0C2', body:'#4E3F66', bodyAlt:'#45385B', bodyDark:'#30263F', line:'#100C1E',
    capH:10, dust:'#B5F5D5', rock:'#5E5076', texture:'glowbricks', grass:'glow',
    deco:['mush', 'mush', 'fern', 'crystal'], cols:['#6FF0D6', '#FF7AD9', '#9D8CFF'],
    critter:'shroomling', ambient:'fireflies' },

  { id:'skyward', name:'Skyward Ruins',
    sky:['#6C63C6', '#FFC6D0'], sun:{ x:.62, y:.66, r:36, col:'#FFEFC2', glow:'#FFD9A8' }, clouds:'#FFE9F0', cloudShade:'#F2C9DA', stars:30,
    top:'#9FE0B5', topDark:'#5DAE80', topHi:'#D2FFE2', body:'#E7E0F0', bodyAlt:'#D9D0E8', bodyDark:'#A598BF', line:'#2A2140',
    capH:11, dust:'#FFFFFF', rock:'#CFC6DF', texture:'marble', grass:'blades',
    deco:['column', 'urn', 'vine', 'flower', 'statue'], cols:['#FFD86B', '#FF9EC4', '#B9A2FF'],
    critter:'clockwork', ambient:'motes' },
];

export const NB = BIOMES.length;
export const CYCLE = NB * BIOME_LEN;

export function biomeIdx(x){ return Math.floor(Math.max(0, x) / BIOME_LEN) % NB; }

// The last 15% of each biome blends into the next one.
export function biomeBlend(x){
  const xx = Math.max(0, x), i = biomeIdx(xx), local = xx % BIOME_LEN;
  const t = local > BIOME_LEN * .85 ? (local - BIOME_LEN * .85) / (BIOME_LEN * .15) : 0;
  return { i, j:(i + 1) % NB, t };
}
