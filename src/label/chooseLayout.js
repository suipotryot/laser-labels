import { computeColumnsLayout, computeDrawingAloneLayout, computeLayout, ORIENTATIONS, STACKED } from './layout.js';
import { columnText, dimensionsLine, listLabelLines, listTextZoneLines } from './listLabelLines.js';
import { largestFittingFontSize, lineWidthPerFontSize } from '../text/fitTextLines.js';
import { driveColumnWidthFor, fitIconColumn } from '../text/fitDriveColumn.js';
import { isTextTooSmallToRead } from '../text/isTextTooSmallToRead.js';
import { aspectRatioOfHardwareIcon } from '../icons/hardwareIcons.js';
import { splitIconZoneFor, usageRowWidthInSides } from './splitIconZone.js';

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

function usageSideOf(spec, layout) {
  const [firstUsageBox] = splitIconZoneFor(spec, layout).usageBoxes;
  return firstUsageBox.width;
}

function layoutWithUsagesBesideTheDrawingIfBigger(spec, layoutWithUsagesBelow, layoutWithUsagesBeside) {
  const areUsagesBiggerBeside = usageSideOf(spec, layoutWithUsagesBeside) > usageSideOf(spec, layoutWithUsagesBelow);
  return areUsagesBiggerBeside ? layoutWithUsagesBeside : layoutWithUsagesBelow;
}

function columnWidthFor(spec, font, height) {
  return hasColumn(spec) ? driveColumnWidthFor(font, { text: columnText(spec) }, height) : 0;
}

function isLayoutUsable(layout, spec, font) {
  return isInsideLabel(layout, spec) && (!hasColumn(spec) || isColumnTextReadable(layout, spec, font));
}

function columnsLayoutsFor(spec, font, iconAspectRatio) {
  const usageCount = spec.usages.length;
  if (!hasColumn(spec) && usageCount === 0) {
    return [];
  }
  const measureWidthsForHeight = (height) => ({
    dimensionsWidth: dimensionsWidthAtHeight(font, spec, height),
    columnWidth: columnWidthFor(spec, font, height),
  });
  const layoutWithUsagesBelow = computeColumnsLayout(spec, iconAspectRatio, measureWidthsForHeight);
  const layoutWithUsagesBeside = computeColumnsLayout(spec, iconAspectRatio, measureWidthsForHeight, usageRowWidthInSides(usageCount));
  const layout = layoutWithUsagesBeside.usageZone ? layoutWithUsagesBesideTheDrawingIfBigger(spec, layoutWithUsagesBelow, layoutWithUsagesBeside) : layoutWithUsagesBelow;
  const isUsefulWithoutColumn = hasColumn(spec) || Boolean(layout.usageZone);
  return [layout].filter((candidate) => isUsefulWithoutColumn && isLayoutUsable(candidate, spec, font));
}

function textInkWidthIn({ orientation, textZone }, spec, font) {
  const lines = listTextZoneLines(spec, orientation);
  if (lines.length === 0) {
    return 0;
  }
  const baseFontSize = largestFittingFontSize(font, lines, textZone);
  return Math.max(...lines.map((line) => baseFontSize * (line.scale ?? 1) * lineWidthPerFontSize(font, line)));
}

function shiftedRightBy(layout, shift) {
  const { usageZone, iconZone, textZone, columnZone } = layout;
  return {
    ...layout,
    ...(usageZone && { usageZone: { ...usageZone, x: usageZone.x + shift } }),
    iconZone: { ...iconZone, x: iconZone.x + shift },
    textZone: { ...textZone, x: textZone.x + shift },
    ...(columnZone && { columnZone: { ...columnZone, x: columnZone.x + shift } }),
  };
}

function contentLeftOf({ usageZone, iconZone }) {
  return (usageZone ?? iconZone).x;
}

function contentRightOf({ textZone, columnZone }) {
  return columnZone ? columnZone.x + columnZone.width : textZone.x + textZone.width;
}

function withTextZoneAroundItsInk(layout, inkWidth) {
  const { textZone, columnZone } = layout;
  const gapBeforeColumn = columnZone ? columnZone.x - textZone.x - textZone.width : 0;
  const columnAfterInk = columnZone && { columnZone: { ...columnZone, x: textZone.x + inkWidth + gapBeforeColumn } };
  return { ...layout, textZone: { ...textZone, width: inkWidth }, ...columnAfterInk };
}

function hasContentBesideTheDrawing(layout, spec) {
  return layout.orientation !== STACKED && (listTextZoneLines(spec, layout.orientation).length > 0 || Boolean(layout.columnZone));
}

function centeredOnLabel(layout, spec, font) {
  if (!hasContentBesideTheDrawing(layout, spec)) {
    return layout;
  }
  const tightLayout = withTextZoneAroundItsInk(layout, textInkWidthIn(layout, spec, font));
  const roomLeftOnTheRight = spec.width - contentLeftOf(tightLayout) - contentRightOf(tightLayout);
  return shiftedRightBy(tightLayout, Math.max(0, roomLeftOnTheRight / 2));
}

function hasNothingBesideTheDrawing(spec) {
  return listLabelLines(spec).length === 0 && !hasColumn(spec);
}

export function chooseLayout(spec, font) {
  if (hasNothingBesideTheDrawing(spec)) {
    return computeDrawingAloneLayout(spec);
  }
  const iconAspectRatio = aspectRatioOfHardwareIcon(spec.hardwareType);
  const scoreOf = (layout) => {
    const textSize = textSizeIn(layout, spec, font);
    return textSize ** TEXT_WEIGHT * drawingHeightIn(layout, spec, iconAspectRatio);
  };
  const layouts = [
    ...columnsLayoutsFor(spec, font, iconAspectRatio),
    ...ORIENTATIONS.map((orientation) => computeLayout(spec, orientation, iconAspectRatio)),
  ];
  const bestLayout = layouts.reduce((best, layout) => (scoreOf(layout) > scoreOf(best) ? layout : best));
  return centeredOnLabel(bestLayout, spec, font);
}
