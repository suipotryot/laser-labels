import { chooseLayout } from './chooseLayout.js';
import { COLUMNS, STACKED } from './layout.js';
import { dimensionsLine, driveLine, listLabelLines } from './listLabelLines.js';
import { fitTextLines } from '../text/fitTextLines.js';
import { fitDriveColumn } from '../text/fitDriveColumn.js';

function placeDimensions(spec, font, textZone) {
  return dimensionsLine(spec) ? fitTextLines(font, [dimensionsLine(spec)], textZone) : [];
}

function placeDriveColumn(spec, font, columnZone) {
  return driveLine(spec) ? [fitDriveColumn(font, driveLine(spec), columnZone)] : [];
}

function placeDimensionsAndDriveColumn(spec, font, { textZone, columnZone }) {
  return [...placeDimensions(spec, font, textZone), ...placeDriveColumn(spec, font, columnZone)];
}

export function placeLabelTextLines(spec, font) {
  const layout = chooseLayout(spec, font);
  if (layout.orientation === COLUMNS) {
    return placeDimensionsAndDriveColumn(spec, font, layout);
  }
  return fitTextLines(font, listLabelLines(spec), layout.textZone, { centered: layout.orientation === STACKED });
}
