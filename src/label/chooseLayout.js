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

function textInkWidthIn({ orientation, textZone }, spec, font) {
  const lines = listTextZoneLines(spec, orientation);
  if (lines.length === 0) {
    return 0;
  }
  const baseFontSize = largestFittingFontSize(font, lines, textZone);
  return Math.max(...lines.map((line) => baseFontSize * (line.scale ?? 1) * lineWidthPerFontSize(font, line)));
}

function shiftedRight(zone, shift) {
  return { ...zone, x: zone.x + shift };
}

function contentRightOf({ textZone, columnZone }) {
  return columnZone ? columnZone.x + columnZone.width : textZone.x + textZone.width;
}

function withTextTightAroundItsInk(layout, inkWidth) {
  const { textZone, columnZone } = layout;
  const gapBeforeColumn = columnZone ? columnZone.x - textZone.x - textZone.width : 0;
  const tightTextZone = { ...textZone, width: inkWidth };
  const tightColumnZone = columnZone && { ...columnZone, x: textZone.x + inkWidth + gapBeforeColumn };
  return { ...layout, textZone: tightTextZone, ...(columnZone && { columnZone: tightColumnZone }) };
}

function hasContentBesideTheDrawing(layout, spec) {
  return layout.orientation !== 'stacked' && (listTextZoneLines(spec, layout.orientation).length > 0 || Boolean(layout.columnZone));
}

function centeredOnLabel(layout, spec, font) {
  if (!hasContentBesideTheDrawing(layout, spec)) {
    return layout;
  }
  const tight = withTextTightAroundItsInk(layout, textInkWidthIn(layout, spec, font));
  const shift = Math.max(0, (spec.width - tight.iconZone.x - contentRightOf(tight)) / 2);
  return {
    ...tight,
    iconZone: shiftedRight(tight.iconZone, shift),
    textZone: shiftedRight(tight.textZone, shift),
    ...(tight.columnZone && { columnZone: shiftedRight(tight.columnZone, shift) }),
  };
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
  return centeredOnLabel(layouts.reduce((best, layout) => (scoreOf(layout) > scoreOf(best) ? layout : best)), spec, font);
}
