import { computeColumnsLayout, computeLayout, ORIENTATIONS } from './layout.js';
import { dimensionsLine, listColumnTexts, listTextZoneLines } from './listLabelLines.js';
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

function hasColumns(spec) {
  return listColumnTexts(spec).length > 0;
}

function isInsideLabel({ textZone, columnZones }, { width }) {
  const lastColumn = columnZones.at(-1);
  return textZone.width >= 0 && columnZones[0].x >= 0 && lastColumn.x + lastColumn.width <= width;
}

function areColumnTextsReadable({ columnZones }, spec, font) {
  return listColumnTexts(spec).every((text, index) => !isTextTooSmallToRead(font, fitIconColumn(font, text, columnZones[index]).textLine));
}

function columnsLayoutsFor(spec, font, iconAspectRatio) {
  if (!hasColumns(spec)) {
    return [];
  }
  const measureWidthsForHeight = (height) => ({
    dimensionsWidth: dimensionsWidthAtHeight(font, spec, height),
    columnWidths: listColumnTexts(spec).map((text) => driveColumnWidthFor(font, { text }, height)),
  });
  return [computeColumnsLayout(spec, iconAspectRatio, measureWidthsForHeight)].filter((layout) => isInsideLabel(layout, spec) && areColumnTextsReadable(layout, spec, font));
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
