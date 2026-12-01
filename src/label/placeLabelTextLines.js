import { chooseLayout } from './chooseLayout.js';
import { DRIVE_COLUMN } from './layout.js';
import { dimensionsLine, driveLine, listLabelLines } from './listLabelLines.js';
import { fitTextLines } from '../text/fitTextLines.js';
import { fitDriveColumn } from '../text/fitDriveColumn.js';

function placeDimensionsAndDriveColumn(spec, font, { textZone, driveZone }) {
  return [
    ...fitTextLines(font, [dimensionsLine(spec)], textZone),
    fitDriveColumn(font, driveLine(spec), driveZone),
  ];
}

export function placeLabelTextLines(spec, font) {
  const layout = chooseLayout(spec, font);
  if (layout.orientation === DRIVE_COLUMN) {
    return placeDimensionsAndDriveColumn(spec, font, layout);
  }
  return fitTextLines(font, listLabelLines(spec), layout.textZone, { centered: layout.orientation === 'stacked' });
}
