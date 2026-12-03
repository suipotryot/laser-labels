const MARGIN_RATIO = 0.08;
const ICON_SHARE = 0.4;

export const COLUMNS = 'columns';
export const STACKED = 'stacked';
const DRAWING_ALONE = 'drawingAlone';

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
  [STACKED]: splitTextAboveIcon,
};

export const ORIENTATIONS = Object.keys(SPLITS);

function iconWidthBesideText(inner, iconAspectRatio, widthLeftByText) {
  const widestUsefulWidth = inner.height * iconAspectRatio;
  const usualWidth = Math.min(inner.width * ICON_SHARE, widestUsefulWidth);
  return Math.min(widestUsefulWidth, Math.max(usualWidth, widthLeftByText));
}

function usageZoneWithRoomLeft(inner, usageRowWidthInSides, roomLeft) {
  if (usageRowWidthInSides <= 0 || roomLeft <= 0) {
    return null;
  }
  const side = Math.min(inner.height, roomLeft / usageRowWidthInSides);
  return { ...inner, width: side * usageRowWidthInSides };
}

export function computeColumnsLayout(size, iconAspectRatio, measureWidthsForHeight, usageRowWidthInSides = 0) {
  const margin = marginFor(size);
  const inner = innerZone(size, margin);
  const { dimensionsWidth, columnWidth } = measureWidthsForHeight(inner.height);
  const hasText = dimensionsWidth > 0;
  const hasColumn = columnWidth > 0;
  const gapCount = Number(hasText) + Number(hasColumn);
  const widthForUsagesIconAndText = inner.width - columnWidth - gapCount * margin;
  const fullDrawingWidth = inner.height * iconAspectRatio;
  const usageZone = usageZoneWithRoomLeft(inner, usageRowWidthInSides, widthForUsagesIconAndText - dimensionsWidth - fullDrawingWidth - margin);
  const usageShift = usageZone ? usageZone.width + margin : 0;
  const widthForIconAndText = widthForUsagesIconAndText - usageShift;
  const iconWidth = iconWidthBesideText(inner, iconAspectRatio, widthForIconAndText - dimensionsWidth);
  const textWidth = hasText ? widthForIconAndText - iconWidth : 0;
  const iconLeft = inner.x + usageShift;
  const textLeft = iconLeft + iconWidth + margin;
  const columnLeft = textLeft + textWidth + (hasText && hasColumn ? margin : 0);
  return {
    orientation: COLUMNS,
    ...(usageZone && { usageZone }),
    iconZone: { ...inner, x: iconLeft, width: iconWidth },
    textZone: { ...inner, x: textLeft, width: textWidth },
    columnZone: { ...inner, x: columnLeft, width: columnWidth },
  };
}

export function computeDrawingAloneLayout(size) {
  const inner = innerZone(size, marginFor(size));
  return { orientation: DRAWING_ALONE, iconZone: inner, textZone: { ...inner, width: 0 } };
}

export function computeLayout(size, orientation, iconAspectRatio) {
  const margin = marginFor(size);
  const inner = innerZone(size, margin);
  return { orientation, ...SPLITS[orientation](inner, margin, iconAspectRatio) };
}
