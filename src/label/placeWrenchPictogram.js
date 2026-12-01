import { chooseLayout } from './chooseLayout.js';
import { COLUMNS } from './layout.js';
import { splitIconZoneFor } from './splitIconZone.js';
import { drawWrenchIcon } from '../icons/wrenchIcon.js';
import { placeInCircle } from '../icons/contours.js';
import { fitTextLines } from '../text/fitTextLines.js';
import { fitIconColumn } from '../text/fitDriveColumn.js';

const GAP_TO_SIZE_PER_ICON_DIAMETER = 0.05;

function wrenchIconCircleIn({ x, y, height }) {
  const radius = height / 2;
  return { x: x + radius, y: y + radius, radius };
}

function sizeZoneIn({ x, y, width, height }) {
  const gap = height * GAP_TO_SIZE_PER_ICON_DIAMETER;
  return { x: x + height + gap, y, width: width - height - gap, height };
}

function placeWrenchInUsageRow(spec, font, layout) {
  const { wrenchBox } = splitIconZoneFor(spec, layout);
  const [sizeLine] = fitTextLines(font, [{ text: spec.wrenchSize }], sizeZoneIn(wrenchBox));
  return { outline: placeInCircle(drawWrenchIcon(), wrenchIconCircleIn(wrenchBox)), sizeLine };
}

function placeWrenchInColumn(spec, font, { columnZones }) {
  const wrenchZone = columnZones.at(-1);
  const { iconCircle, textLine } = fitIconColumn(font, spec.wrenchSize, wrenchZone);
  return { outline: placeInCircle(drawWrenchIcon(), iconCircle), sizeLine: textLine };
}

export function placeWrenchPictogram(spec, font) {
  if (!spec.wrenchSize) {
    return null;
  }
  const layout = chooseLayout(spec, font);
  return layout.orientation === COLUMNS ? placeWrenchInColumn(spec, font, layout) : placeWrenchInUsageRow(spec, font, layout);
}
