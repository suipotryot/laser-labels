import { computeColumnsLayout, computeLayout, ORIENTATIONS } from './layout.js';
import { columnText, dimensionsLine, listTextZoneLines } from './listLabelLines.js';
import { largestFittingFontSize, lineWidthPerFontSize } from '../text/fitTextLines.js';
import { driveColumnWidthFor, fitIconColumn } from '../text/fitDriveColumn.js';
import { isTextTooSmallToRead } from '../text/isTextTooSmallToRead.js';
import { aspectRatioOfHardwareIcon } from '../icons/hardwareIcons.js';
import { splitIconZoneFor } from './splitIconZone.js';

const TEXT_WEIGHT = 2;

function textSizeIn({ orientation, textZone }, spec, font) {
  const lines = listTextZoneLines(spec, orientation);
  return lines.length > 0 ? largestFittingFontSize(font, lines, textZone) : 1;
}

function drawingHeightIn(layout, spec, iconAspectRatio) {
  const { drawingZone } = splitIconZoneFor(spec, layout);
  return Math.min(drawingZone.height, drawingZone.width / iconAspectRatio);
}

function dimensionsWidthAtHeight(font, spec, height) {
  const line = dimensionsLine(spec);
  if (!line) {
    return 0;
  }
  const fontSize = largestFittingFontSize(font, [line], { width: Infinity, height });
  return fontSize * line.scale * lineWidthPerFontSize(font, line);
}

function hasColumn(spec) {
  return Boolean(columnText(spec));
}

function isInsideLabel({ textZone, columnZone }, { width }) {
  return textZone.width >= 0 && columnZone.x >= 0 && columnZone.x + columnZone.width <= width;
}

function isColumnTextReadable({ columnZone }, spec, font) {
  return !isTextTooSmallToRead(font, fitIconColumn(font, columnText(spec), columnZone).textLine);
}

function columnsLayoutsFor(spec, font, iconAspectRatio) {
  if (!hasColumn(spec)) {
    return [];
  }
  const measureWidthsForHeight = (height) => ({
    dimensionsWidth: dimensionsWidthAtHeight(font, spec, height),
    columnWidth: driveColumnWidthFor(font, { text: columnText(spec) }, height),
  });
  return [computeColumnsLayout(spec, iconAspectRatio, measureWidthsForHeight)].filter((layout) => isInsideLabel(layout, spec) && isColumnTextReadable(layout, spec, font));
}

export function chooseLayout(spec, font) {
  const iconAspectRatio = aspectRatioOfHardwareIcon(spec.hardwareType);
  const scoreOf = (layout) => {
    const textSize = textSizeIn(layout, spec, font);
    return textSize ** TEXT_WEIGHT * drawingHeightIn(layout, spec, iconAspectRatio);
  };
  const layouts = [
    ...columnsLayoutsFor(spec, font, iconAspectRatio),
    ...ORIENTATIONS.map((orientation) => computeLayout(spec, orientation, iconAspectRatio)),
  ];
  return layouts.reduce((best, layout) => (scoreOf(layout) > scoreOf(best) ? layout : best));
}
