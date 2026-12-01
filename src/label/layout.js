const MARGIN_RATIO = 0.08;
const ICON_SHARE = 0.4;

export const COLUMNS = 'columns';

function marginFor({ width, height }) {
  return Math.min(width, height) * MARGIN_RATIO;
}

function innerZone({ width, height }, margin) {
  return { x: margin, y: margin, width: width - 2 * margin, height: height - 2 * margin };
}

function splitSideBySide(inner, gap, iconAspectRatio) {
  const iconWidth = Math.min(inner.width * ICON_SHARE, inner.height * iconAspectRatio);
  return {
    iconZone: { ...inner, width: iconWidth },
    textZone: { ...inner, x: inner.x + iconWidth + gap, width: inner.width - iconWidth - gap },
  };
}

function splitTextAboveIcon(inner, gap, iconAspectRatio) {
  const iconHeight = Math.min(inner.height * ICON_SHARE, inner.width / iconAspectRatio);
  return {
    textZone: { ...inner, height: inner.height - iconHeight - gap },
    iconZone: { ...inner, y: inner.y + inner.height - iconHeight, height: iconHeight },
  };
}

const SPLITS = {
  sideBySide: splitSideBySide,
  stacked: splitTextAboveIcon,
};

export const ORIENTATIONS = Object.keys(SPLITS);

function iconWidthBesideText(inner, iconAspectRatio, widthLeftByText) {
  const widestUsefulWidth = inner.height * iconAspectRatio;
  const usualWidth = Math.min(inner.width * ICON_SHARE, widestUsefulWidth);
  return Math.min(widestUsefulWidth, Math.max(usualWidth, widthLeftByText));
}

function columnZonesFrom(inner, left, margin, columnWidths) {
  let columnLeft = left;
  return columnWidths.map((width) => {
    const zone = { ...inner, x: columnLeft, width };
    columnLeft += width + margin;
    return zone;
  });
}

function sumOf(widths) {
  return widths.reduce((total, width) => total + width, 0);
}

export function computeColumnsLayout(size, iconAspectRatio, measureWidthsForHeight) {
  const margin = marginFor(size);
  const inner = innerZone(size, margin);
  const { dimensionsWidth, columnWidths } = measureWidthsForHeight(inner.height);
  const hasText = dimensionsWidth > 0;
  const columnsWidth = sumOf(columnWidths) + (columnWidths.length - 1) * margin;
  const widthForIconAndText = inner.width - columnsWidth - (hasText ? 2 : 1) * margin;
  const iconWidth = iconWidthBesideText(inner, iconAspectRatio, widthForIconAndText - dimensionsWidth);
  const textWidth = hasText ? widthForIconAndText - iconWidth : 0;
  const textLeft = inner.x + iconWidth + margin;
  const columnsLeft = textLeft + textWidth + (hasText ? margin : 0);
  return {
    orientation: COLUMNS,
    iconZone: { ...inner, width: iconWidth },
    textZone: { ...inner, x: textLeft, width: textWidth },
    columnZones: columnZonesFrom(inner, columnsLeft, margin, columnWidths),
  };
}

export function computeLayout(size, orientation, iconAspectRatio) {
  const margin = marginFor(size);
  const inner = innerZone(size, margin);
  return { orientation, ...SPLITS[orientation](inner, margin, iconAspectRatio) };
}
