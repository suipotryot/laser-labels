import { fitTextLines, lineWidthPerFontSize } from './fitTextLines.js';
import { fontBoxHeightPerFontSize } from './fontMetrics.js';

const ICON_DIAMETER_PER_FONT_SIZE = 2.2;
const GAP_PER_FONT_SIZE = 0.3;

const ICON_AND_GAP_PER_FONT_SIZE = ICON_DIAMETER_PER_FONT_SIZE + GAP_PER_FONT_SIZE;

function columnHeightPerFontSize(font) {
  return ICON_AND_GAP_PER_FONT_SIZE + fontBoxHeightPerFontSize(font);
}

function fontSizeAllowedByHeight(font, height) {
  return height / columnHeightPerFontSize(font);
}

function widestPerFontSize(font, driveLine) {
  return Math.max(ICON_DIAMETER_PER_FONT_SIZE, lineWidthPerFontSize(font, { text: driveLine.text }));
}

export function driveColumnWidthFor(font, driveLine, height) {
  return fontSizeAllowedByHeight(font, height) * widestPerFontSize(font, driveLine);
}

function fontSizeAllowedByWidth(font, driveLine, width) {
  return width / widestPerFontSize(font, driveLine);
}

function columnFontSize(font, driveLine, zone) {
  return Math.min(fontSizeAllowedByHeight(font, zone.height), fontSizeAllowedByWidth(font, driveLine, zone.width));
}

function iconCircleAt(zone, top, fontSize) {
  const radius = (fontSize * ICON_DIAMETER_PER_FONT_SIZE) / 2;
  return { x: zone.x + zone.width / 2, y: top + radius, radius };
}

export function fitIconColumn(font, text, zone) {
  const fontSize = columnFontSize(font, { text }, zone);
  const columnHeight = fontSize * columnHeightPerFontSize(font);
  const top = zone.y + (zone.height - columnHeight) / 2;
  const textTop = top + fontSize * ICON_AND_GAP_PER_FONT_SIZE;
  const textZone = { x: zone.x, y: textTop, width: zone.width, height: fontSize * fontBoxHeightPerFontSize(font) };
  const [textLine] = fitTextLines(font, [{ text }], textZone, { centered: true });
  return { iconCircle: iconCircleAt(zone, top, fontSize), textLine };
}

export function fitDriveColumn(font, driveLine, zone) {
  const { iconCircle, textLine } = fitIconColumn(font, driveLine.text, zone);
  return { ...textLine, leadingIcon: driveLine.leadingIcon, leadingIconCircle: iconCircle };
}
