import { ApiError } from './ApiError.js';
import { normalizeWing } from './normalize.js';

/**
 * The society layout, used to validate every flat that is registered or imported.
 *
 *   A block : 4 floors x 4 flats  -> A-101 ... A-104, A-201 ... A-404
 *   B block : 4 floors x 4 flats  -> B-101 ... B-404
 *   C block : row houses 1-5      -> C-1 ... C-5
 *   D block : row houses 1-10     -> D-1 ... D-10
 */
export const SOCIETY_BLOCKS = [
  { wing: 'A', label: 'A Block', type: 'apartment', floors: 4, unitsPerFloor: 4 },
  { wing: 'B', label: 'B Block', type: 'apartment', floors: 4, unitsPerFloor: 4 },
  { wing: 'C', label: 'C Block', type: 'row-house', units: 5 },
  { wing: 'D', label: 'D Block', type: 'row-house', units: 10 },
];

/** Not flats, but the committee office and staff records still need a value here. */
export const NON_RESIDENTIAL_FLATS = ['OFFICE'];

const BLOCK_BY_WING = new Map(SOCIETY_BLOCKS.map((block) => [block.wing, block]));

/** Flat numbers inside one block, in ascending order, without the wing prefix. */
export function flatsForWing(wingValue) {
  const block = BLOCK_BY_WING.get(normalizeWing(wingValue));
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

/** Shape used by scripts and docs: every block with its flats. */
export function blockSummary() {
  return SOCIETY_BLOCKS.map((block) => ({
    wing: block.wing,
    label: block.label,
    type: block.type,
    description:
      block.type === 'apartment'
        ? `${block.floors} floors x ${block.unitsPerFloor} flats`
        : `Row houses ${block.units}`,
    flats: flatsForWing(block.wing),
  }));
}

function describeBlock(block) {
  const flats = flatsForWing(block.wing);
  if (block.type === 'apartment') {
    return `${block.label} has ${block.floors} floors with ${block.unitsPerFloor} flats each (${block.wing}-${flats[0]} to ${block.wing}-${flats[flats.length - 1]})`;
  }
  return `${block.label} has row houses ${block.wing}-1 to ${block.wing}-${block.units}`;
}

/**
 * Validates a wing + flat pair and returns the canonical pair to store.
 * Accepts "B 204", "b-204", "B204" or "204" with wing B; "Office" with no wing.
 */
export function readFlat(wingValue, flatValue) {
  const rawFlat = String(flatValue ?? '').trim();
  if (!rawFlat) throw new ApiError(400, 'Flat number is required');

  const lettersOnly = rawFlat.toUpperCase().replace(/[^A-Z]/g, '');
  if (NON_RESIDENTIAL_FLATS.includes(lettersOnly)) {
    return { wing: '', flatNumber: lettersOnly };
  }

  const wing = normalizeWing(wingValue || '');
  if (!wing) throw new ApiError(400, 'Choose a block: A, B, C or D');

  const block = BLOCK_BY_WING.get(wing);
  if (!block) throw new ApiError(400, `Block must be A, B, C or D, not "${wing}"`);

  let flat = rawFlat.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (flat.startsWith(wing) && flat.length > wing.length) flat = flat.slice(wing.length);

  if (!flatsForWing(wing).includes(flat)) {
    throw new ApiError(400, `${describeBlock(block)} — "${rawFlat}" is not a flat in this society`);
  }

  return { wing, flatNumber: flat };
}
