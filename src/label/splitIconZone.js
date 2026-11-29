const USAGE_ROW_HEIGHT_SHARE = 0.25;
const GAP_TO_USAGE_SIDE_RATIO = 0.25;
const WRENCH_WIDTH_IN_USAGE_SIDES = 2;

function slotWidthsInSides(usageCount, hasWrench) {
  const usageWidths = Array.from({ length: usageCount }, () => 1);
  return hasWrench ? [...usageWidths, WRENCH_WIDTH_IN_USAGE_SIDES] : usageWidths;
}

function rowWidthInSides(slotWidths) {
  const gapCount = slotWidths.length - 1;
  return slotWidths.reduce((total, width) => total + width, 0) + gapCount * GAP_TO_USAGE_SIDE_RATIO;
}

function sideFor(iconZone, slotWidths) {
  return Math.min(iconZone.height * USAGE_ROW_HEIGHT_SHARE, iconZone.width / rowWidthInSides(slotWidths));
}

function rowHeightFor(side) {
  return side * (1 + GAP_TO_USAGE_SIDE_RATIO);
}

function slotBoxesAlongTheBottom(iconZone, slotWidths, side) {
  const rowLeft = iconZone.x + (iconZone.width - rowWidthInSides(slotWidths) * side) / 2;
  let slotLeft = rowLeft;
  return slotWidths.map((widthInSides) => {
    const box = { x: slotLeft, y: iconZone.y + iconZone.height - side, width: widthInSides * side, height: side };
    slotLeft += box.width + side * GAP_TO_USAGE_SIDE_RATIO;
    return box;
  });
}

export function splitIconZone(iconZone, usageCount, { hasWrench = false } = {}) {
  const slotWidths = slotWidthsInSides(usageCount, hasWrench);
  if (slotWidths.length === 0) {
    return { drawingZone: iconZone, usageBoxes: [], wrenchBox: null };
  }
  const side = sideFor(iconZone, slotWidths);
  const boxes = slotBoxesAlongTheBottom(iconZone, slotWidths, side);
  return {
    drawingZone: { ...iconZone, height: iconZone.height - rowHeightFor(side) },
    usageBoxes: boxes.slice(0, usageCount),
    wrenchBox: hasWrench ? boxes.at(-1) : null,
  };
}

export function splitIconZoneFor(spec, iconZone) {
  return splitIconZone(iconZone, spec.usages.length, { hasWrench: Boolean(spec.wrenchSize) });
}
