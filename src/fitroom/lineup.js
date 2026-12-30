// The hero's depth of field (ShopTheLook.jsx): how a pair looks by its distance
// from the middle of the line-up. Read on every frame, so the glide pulls focus.
const SCALE = [1, 0.84, 0.68, 0.57];
const BLUR = [0, 3, 7, 11];
const OPACITY = [1, 0.75, 0.45, 0.16];

function between(distance, stops) {
  const low = Math.min(Math.floor(distance), stops.length - 1);
  const high = Math.min(low + 1, stops.length - 1);
  return stops[low] + (stops[high] - stops[low]) * (distance - low);
}
export const wrap = (value, count) => ((value % count) + count) % count;

// `position` is the pair standing in the middle (fractional while gliding).
// `open` runs 0 to 1 as the panel opens: the pair moves left, the others leave.
export function placePair({ index, count, position, open = 0, width, phone }) {
  const offset = wrap(index - position + count / 2, count) - count / 2; // shortest way round
  const far = Math.abs(offset);
  const gap = width * (phone ? 0.47 : 0.22);
  const seam = Math.min(1, Math.max(0, (count / 2 - far) * 2)); // invisible where the loop joins
  return {
    x: width * (0.5 - (phone ? 0 : 0.16 * open)) + offset * gap * (1 + 0.7 * open),
    scale: between(far, SCALE),
    blur: between(far, BLUR),
    opacity: between(far, OPACITY) * seam * (1 - open * Math.min(1, far)),
    zIndex: 30 - Math.round(far * 10),
  };
}
