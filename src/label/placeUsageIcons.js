import { chooseLayout } from './chooseLayout.js';
import { splitIconZoneFor } from './splitIconZone.js';
import { drawUsageIcon } from '../icons/usageIcons.js';
import { placeTogetherInBox } from '../icons/contours.js';

function placeUsageIconInBox(usage, box) {
  const { filled, strokes } = drawUsageIcon(usage);
  const { placedDrawings: [placedFilled, placedStrokes], scale } = placeTogetherInBox([filled, strokes], box);
  return { usage, filled: placedFilled, strokes: placedStrokes, scale };
}

export function placeUsageIcons(spec, font) {
  const { iconZone } = chooseLayout(spec, font);
  const { usageBoxes } = splitIconZoneFor(spec, iconZone);
  return spec.usages.map((usage, index) => placeUsageIconInBox(usage, usageBoxes[index]));
}
