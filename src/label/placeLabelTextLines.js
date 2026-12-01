import { chooseLayout } from './chooseLayout.js';
import { COLUMNS } from './layout.js';
import { dimensionsLine, driveLine, listLabelLines } from './listLabelLines.js';
import { fitTextLines } from '../text/fitTextLines.js';
import { fitDriveColumn } from '../text/fitDriveColumn.js';

function placeDimensions(spec, font, textZone) {
  return dimensionsLine(spec) ? fitTextLines(font, [dimensionsLine(spec)], textZone) : [];
}

function placeDriveColumn(spec, font, driveZone) {
  return driveLine(spec) ? [fitDriveColumn(font, driveLine(spec), driveZone)] : [];
}

function placeDimensionsAndDriveColumn(spec, font, { textZone, columnZones }) {
  const [driveZone] = columnZones;
  return [...placeDimensions(spec, font, textZone), ...placeDriveColumn(spec, font, driveZone)];
}

export function placeLabelTextLines(spec, font) {
  const layout = chooseLayout(spec, font);
  if (layout.orientation === COLUMNS) {
    return placeDimensionsAndDriveColumn(spec, font, layout);
  }
  return fitTextLines(font, listLabelLines(spec), layout.textZone, { centered: layout.orientation === 'stacked' });
}
