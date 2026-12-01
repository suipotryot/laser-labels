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

function renderFrame(spec) {
  const pathData = toSvgPathData(polygonWithRoundedCorners(frameCorners(spec)));
  return `<path data-frame="frame" d="${pathData}"/>`;
}

function renderOptionalFrame(spec) {
  return spec.hasFrame ? renderFrame(spec) : '';
}

function renderDriveIcon({ leadingIcon, leadingIconCircle }) {
  const pathData = toSvgPathData(drawDriveIconInCircle(leadingIcon, leadingIconCircle));
  return `<path data-drive-icon="${escapeXml(leadingIcon)}" d="${pathData}"/>`;
}

function renderOptionalDriveIcon(placedLine) {
  return hasLeadingIcon(placedLine) ? renderDriveIcon(placedLine) : '';
}

function renderLineText(font, placedLine) {
  const pathData = toSvgPathData(outlineTextLine(font, placedLine));
  return `<path aria-label="${escapeXml(placedLine.text)}" d="${pathData}"/>`;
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
  return `<path data-hardware-strokes="${escapeXml(hardwareTypeKey)}" d="${toSvgPathData(strokes)}"/>`;
}

function renderOptionalHardwareStrokes(hardwareTypeKey, strokes) {
  return strokes.length > 0 ? renderHardwareStrokes(hardwareTypeKey, strokes) : '';
}

function renderHardwareIcon(spec, font) {
  const { outline, strokes } = placeHardwareIcon(spec, font);
  const pathData = toSvgPathData(outline);
  return `<path data-hardware-outline="${escapeXml(spec.hardwareType)}" d="${pathData}"/>` + renderOptionalHardwareStrokes(spec.hardwareType, strokes);
}

function renderUsageStrokes(usage, strokes) {
  return strokes.length > 0 ? `<path data-usage-strokes="${escapeXml(usage)}" d="${toSvgPathData(strokes)}"/>` : '';
}

function renderUsageIcon({ usage, outline, strokes }) {
  return `<path data-usage-icon="${escapeXml(usage)}" d="${toSvgPathData(outline)}"/>` + renderUsageStrokes(usage, strokes);
}

function renderUsageIcons(spec, font) {
  return placeUsageIcons(spec, font).map(renderUsageIcon).join('');
}

function renderWrenchPictogram(spec, font) {
  const pictogram = placeWrenchPictogram(spec, font);
  if (!pictogram) {
    return '';
  }
  return `<path data-wrench-icon="wrench" d="${toSvgPathData(pictogram.outline)}"/>` + renderLineText(font, pictogram.sizeLine);
}

function renderSvg({ width, height }, content) {
  return svgMarkup`<svg xmlns="http://www.w3.org/2000/svg" width="${width}mm" height="${height}mm" viewBox="0 0 ${width} ${height}" fill="none" stroke="#000" stroke-width="${STROKE_WIDTH}">${content}</svg>`;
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
