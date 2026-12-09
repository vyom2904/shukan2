/**
 * Mirrors server/src/utils/flats.js — the API rejects flats outside this layout,
 * so keep the two lists in step if the society ever adds a block or a floor.
 *
 *   A, B : 4 floors x 4 flats -> A-101 ... A-404
 *   C    : row houses 1-5
 *   D    : row houses 1-10
 */
export const SOCIETY_BLOCKS = [
  { wing: 'A', label: 'A Block', type: 'apartment', floors: 4, unitsPerFloor: 4 },
  { wing: 'B', label: 'B Block', type: 'apartment', floors: 4, unitsPerFloor: 4 },
  { wing: 'C', label: 'C Block', type: 'row-house', units: 5 },
  { wing: 'D', label: 'D Block', type: 'row-house', units: 10 },
];

export function blockFor(wing) {
  const wanted = String(wing || '').toUpperCase();
  return SOCIETY_BLOCKS.find((block) => block.wing === wanted) || null;
}

export function flatsForWing(wing) {
  const block = blockFor(wing);
  if (!block) return [];

  if (block.type === 'apartment') {
    const flats = [];
    for (let floor = 1; floor <= block.floors; floor += 1) {
      for (let unit = 1; unit <= block.unitsPerFloor; unit += 1) {
        flats.push(`${floor}0${unit}`);
      }
    }
    return flats;
  }

  return Array.from({ length: block.units }, (_, index) => String(index + 1));
}

/** Flats grouped for the dropdown: one group per floor for flats, one for row houses. */
export function flatGroups(wing) {
  const block = blockFor(wing);
  const flats = flatsForWing(wing);
  if (!block) return [];

  if (block.type === 'apartment') {
    return Array.from({ length: block.floors }, (_, index) => {
      const floor = index + 1;
      return { label: `Floor ${floor}`, flats: flats.filter((flat) => flat.startsWith(String(floor))) };
    });
  }

  return [{ label: 'Row houses', flats }];
}

export function blockDescription(wing) {
  const block = blockFor(wing);
  if (!block) return '';
  return block.type === 'apartment'
    ? `${block.floors} floors × ${block.unitsPerFloor} flats`
    : `Row houses ${block.wing}-1 to ${block.wing}-${block.units}`;
}
