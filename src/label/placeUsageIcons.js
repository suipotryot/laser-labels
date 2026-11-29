import { chooseLayout } from './chooseLayout.js';
import { splitIconZoneFor } from './splitIconZone.js';
import { drawUsageIcon } from '../icons/usageIcons.js';
import { placeTogetherInBox } from '../icons/contours.js';

function placeUsageIconInBox(usage, box) {
  const { outline, strokes } = drawUsageIcon(usage);
  const { placedDrawings: [placedOutline, placedStrokes], scale } = placeTogetherInBox([outline, strokes], box);
  return { usage, outline: placedOutline, strokes: placedStrokes, scale };
}

export function placeUsageIcons(spec, font) {
  const { iconZone } = chooseLayout(spec, font);
  const { usageBoxes } = splitIconZoneFor(spec, iconZone);
  return spec.usages.map((usage, index) => placeUsageIconInBox(usage, usageBoxes[index]));
}
