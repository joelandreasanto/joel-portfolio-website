/* ============================================================================
   TOURIST TRAP — MODEL IDS (Patch 3)
   The names a .glb model can be listed under in public/models/manifest.json,
   besides the landmark ids in data/landmarks.js. Pure data (no Three.js), so
   scripts/sync-models.mjs can read it from Node.
   ============================================================================ */

/** Natural height of each foliage species' geometry (metres), for .glb normalisation and scaling. */
export const TREE_HEIGHTS = { palm: 6.2, pine: 6.4, snowPine: 6.4, cypress: 4.9, cherry: 4.6, acacia: 3.6, jungleTree: 6.8, olive: 3.6, deadTree: 2.6, broadleaf: 5.2, bush: 0.9, hedge: 0.9 };

/** Every procedural foliage species (biomes/trees.js), each replaceable by public/models/foliage/<id>.glb. */
export const FOLIAGE_IDS = ['palm', 'broadleaf', 'jungleTree', 'olive', 'cherry', 'acacia', 'bush', 'hedge', 'pine', 'snowPine', 'cypress', 'deadTree', 'rock', 'redRock', 'snowRock', 'cactus', 'dune', 'orangeDune'];

/** Small tile props (landmarks/specials.js propSlot), each replaceable by public/models/props/<id>.glb. */
export const PROP_IDS = ['tuk_tuk'];
