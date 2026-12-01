import { computeDriveColumnLayout, computeLayout, ORIENTATIONS } from './layout.js';
import { dimensionsLine, driveLine, listTextZoneLines } from './listLabelLines.js';
import { largestFittingFontSize, lineWidthPerFontSize } from '../text/fitTextLines.js';
import { driveColumnWidthFor } from '../text/fitDriveColumn.js';
import { aspectRatioOfHardwareIcon } from '../icons/hardwareIcons.js';
import { splitIconZoneFor } from './splitIconZone.js';

const TEXT_WEIGHT = 2;

function textSizeIn({ orientation, textZone }, spec, font) {
  const lines = listTextZoneLines(spec, orientation);
  return lines.length > 0 ? largestFittingFontSize(font, lines, textZone) : 1;
}

function drawingHeightIn({ iconZone }, spec, iconAspectRatio) {
  const { drawingZone } = splitIconZoneFor(spec, iconZone);
  return Math.min(drawingZone.height, drawingZone.width / iconAspectRatio);
}

function dimensionsWidthAtHeight(font, line, height) {
  const fontSize = largestFittingFontSize(font, [line], { width: Infinity, height });
  return fontSize * line.scale * lineWidthPerFontSize(font, line);
}

function hasDriveColumn(spec) {
  return Boolean(dimensionsLine(spec) && driveLine(spec));
}

function isInsideLabel({ textZone, driveZone }, { width }) {
  return textZone.width > 0 && driveZone.x >= 0 && driveZone.x + driveZone.width <= width;
}

function driveColumnLayoutsFor(spec, font, iconAspectRatio) {
  if (!hasDriveColumn(spec)) {
    return [];
  }
  const measureWidthsForHeight = (height) => ({
    dimensionsWidth: dimensionsWidthAtHeight(font, dimensionsLine(spec), height),
    driveWidth: driveColumnWidthFor(font, driveLine(spec), height),
  });
  return [computeDriveColumnLayout(spec, iconAspectRatio, measureWidthsForHeight)].filter((layout) => isInsideLabel(layout, spec));
}

export function chooseLayout(spec, font) {
  const iconAspectRatio = aspectRatioOfHardwareIcon(spec.hardwareType);
  const scoreOf = (layout) => {
    const textSize = textSizeIn(layout, spec, font);
    return textSize ** TEXT_WEIGHT * drawingHeightIn(layout, spec, iconAspectRatio);
  };
  const layouts = [
    ...ORIENTATIONS.map((orientation) => computeLayout(spec, orientation, iconAspectRatio)),
    ...driveColumnLayoutsFor(spec, font, iconAspectRatio),
  ];
  return layouts.reduce((best, layout) => (scoreOf(layout) > scoreOf(best) ? layout : best));
}
