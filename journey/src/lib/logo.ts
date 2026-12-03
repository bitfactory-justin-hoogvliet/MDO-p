/**
 * The logo as shapes in a 64×64 box: a tile with a cut corner, an open arc on top, a dot and a
 * smile. Colours come from the app (see App.vue), not from the original logo, but keep its
 * contrast: a light arc against warm dot and smile on a dark tile.
 */
export const LOGO_VIEWBOX = '0 0 64 64'

/** Square tile with the bottom-left corner cut off. */
export const LOGO_TILE = 'M7 0H57a7 7 0 0 1 7 7V57a7 7 0 0 1-7 7H17L0 47V7a7 7 0 0 1 7-7Z'

/** Open arc over the top, from lower left to upper right. */
export const LOGO_ARC = 'M17.3 38.5A17 17 0 1 1 48 24.2'

export const LOGO_DOT = { cx: 32, cy: 33, r: 3.8 }

/** The smile, from left round the bottom to the right. */
export const LOGO_SMILE = 'M11.3 35.6A21 21 0 0 0 52.3 37.4'

export const LOGO_STROKE = 6.5
