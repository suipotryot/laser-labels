import { placeLabelTextLines } from './placeLabelTextLines.js';
import { outlineTextLine } from '../text/outlineTextLine.js';
import { svgMarkup } from '../svg/svgMarkup.js';
import { toSvgPathData } from '../svg/pathData.js';
import { escapeXml } from '../svg/escapeXml.js';
import { hasLeadingIcon } from '../text/fitTextLines.js';
import { drawDriveIconInCircle } from '../icons/driveIcons.js';
import { placeHardwareIcon } from './placeHardwareIcon.js';
import { placeUsageIcons } from './placeUsageIcons.js';
import { polygonWithRoundedCorners } from '../icons/contours.js';
import { placeWrenchPictogram } from './placeWrenchPictogram.js';

const STROKE_WIDTH = 0.1;
const LINE_COLOR = '#ff0000';
const FILL_COLOR = '#0000ff';
const FRAME_CORNER_RATIO = 0.1;

function frameCorners({ width, height }) {
  const inset = STROKE_WIDTH / 2;
  const rounding = Math.min(width, height) * FRAME_CORNER_RATIO;
  return [
    { x: inset, y: inset, rounding },
    { x: inset, y: height - inset, rounding },
    { x: width - inset, y: height - inset, rounding },
    { x: width - inset, y: inset, rounding },
  ];
}

function renderLinePath(attributesMarkup, commands) {
  return svgMarkup`<path ${attributesMarkup} fill="none" stroke="${LINE_COLOR}" stroke-width="${STROKE_WIDTH}" d="${toSvgPathData(commands)}"/>`;
}

function renderFillPath(attributesMarkup, commands) {
  return svgMarkup`<path ${attributesMarkup} fill="${FILL_COLOR}" fill-rule="evenodd" stroke="none" d="${toSvgPathData(commands)}"/>`;
}

function renderFrame(spec) {
  return renderLinePath('data-frame="frame"', polygonWithRoundedCorners(frameCorners(spec)));
}

function renderOptionalFrame(spec) {
  return spec.hasFrame ? renderFrame(spec) : '';
}

function renderDriveIcon({ leadingIcon, leadingIconCircle }) {
  return renderFillPath(`data-drive-icon="${escapeXml(leadingIcon)}"`, drawDriveIconInCircle(leadingIcon, leadingIconCircle));
}

function renderOptionalDriveIcon(placedLine) {
  return hasLeadingIcon(placedLine) ? renderDriveIcon(placedLine) : '';
}

function renderLineText(font, placedLine) {
  return renderFillPath(`aria-label="${escapeXml(placedLine.text)}"`, outlineTextLine(font, placedLine));
}

function renderLine(font, placedLine) {
  return renderOptionalDriveIcon(placedLine) + renderLineText(font, placedLine);
}

function renderLines(spec, font) {
  return placeLabelTextLines(spec, font)
    .map((placedLine) => renderLine(font, placedLine))
    .join('');
}

function renderHardwareStrokes(hardwareTypeKey, strokes) {
  return renderLinePath(`data-hardware-strokes="${escapeXml(hardwareTypeKey)}"`, strokes);
}

function renderOptionalHardwareStrokes(hardwareTypeKey, strokes) {
  return strokes.length > 0 ? renderHardwareStrokes(hardwareTypeKey, strokes) : '';
}

function renderHardwareIcon(spec, font) {
  const { outline, strokes } = placeHardwareIcon(spec, font);
  return renderLinePath(`data-hardware-outline="${escapeXml(spec.hardwareType)}"`, outline) + renderOptionalHardwareStrokes(spec.hardwareType, strokes);
}

function renderOptionalUsageFill(usage, filled) {
  return filled.length > 0 ? renderFillPath(`data-usage-fill="${escapeXml(usage)}"`, filled) : '';
}

function renderOptionalUsageStrokes(usage, strokes) {
  return strokes.length > 0 ? renderLinePath(`data-usage-strokes="${escapeXml(usage)}"`, strokes) : '';
}

function renderUsageIcon({ usage, filled, strokes }) {
  return `<g data-usage-icon="${escapeXml(usage)}">${renderOptionalUsageFill(usage, filled)}${renderOptionalUsageStrokes(usage, strokes)}</g>`;
}

function renderUsageIcons(spec, font) {
  return placeUsageIcons(spec, font).map(renderUsageIcon).join('');
}

function renderWrenchPictogram(spec, font) {
  const pictogram = placeWrenchPictogram(spec, font);
  if (!pictogram) {
    return '';
  }
  return renderFillPath('data-wrench-icon="wrench"', pictogram.outline) + renderLineText(font, pictogram.sizeLine);
}

function renderSvg({ width, height }, content) {
  return svgMarkup`<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}">${content}</svg>`;
}

function renderLabelContent(spec, font) {
  return [
    renderOptionalFrame(spec),
    renderHardwareIcon(spec, font),
    renderUsageIcons(spec, font),
    renderWrenchPictogram(spec, font),
    renderLines(spec, font),
  ].join('');
}

export function renderLabel(spec, font) {
  return renderSvg(spec, renderLabelContent(spec, font));
}
