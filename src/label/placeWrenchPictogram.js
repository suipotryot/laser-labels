import { chooseLayout } from './chooseLayout.js';
import { splitIconZoneFor } from './splitIconZone.js';
import { drawWrenchIcon } from '../icons/wrenchIcon.js';
import { placeInCircle } from '../icons/contours.js';
import { fitTextLines } from '../text/fitTextLines.js';

const GAP_TO_SIZE_PER_ICON_DIAMETER = 0.05;

function wrenchIconCircleIn({ x, y, height }) {
  const radius = height / 2;
  return { x: x + radius, y: y + radius, radius };
}

function sizeZoneIn({ x, y, width, height }) {
  const gap = height * GAP_TO_SIZE_PER_ICON_DIAMETER;
  return { x: x + height + gap, y, width: width - height - gap, height };
}

export function placeWrenchPictogram(spec, font) {
  if (!spec.wrenchSize) {
    return null;
  }
  const { iconZone } = chooseLayout(spec, font);
  const { wrenchBox } = splitIconZoneFor(spec, iconZone);
  const iconCircle = wrenchIconCircleIn(wrenchBox);
  const [sizeLine] = fitTextLines(font, [{ text: spec.wrenchSize }], sizeZoneIn(wrenchBox));
  return { outline: placeInCircle(drawWrenchIcon(), iconCircle), sizeLine };
}
