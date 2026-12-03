import { aspectRatioOfHardwareIcon } from '../icons/hardwareIcons.js';
import { COLUMNS } from './layout.js';

const USAGE_ROW_HEIGHT_SHARE = 0.3;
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

function usageSlotWidthsInSides(usageCount) {
  return slotWidthsInSides(usageCount, false);
}

export function usageRowWidthInSides(usageCount) {
  return usageCount === 0 ? 0 : rowWidthInSides(usageSlotWidthsInSides(usageCount));
}

function rowHeightFor(side) {
  return side * (1 + GAP_TO_USAGE_SIDE_RATIO);
}

function drawingHeightAtFullWidthIn(iconZone, drawingAspectRatio) {
  return iconZone.width / drawingAspectRatio;
}

function sideFittingUnderDrawing(iconZone, drawingAspectRatio) {
  const drawingHeight = drawingHeightAtFullWidthIn(iconZone, drawingAspectRatio);
  const heightLeftUnderDrawing = Math.max(0, iconZone.height - drawingHeight);
  return heightLeftUnderDrawing / rowHeightFor(1);
}

function sideFor(iconZone, slotWidths, drawingAspectRatio) {
  const growthLimitedByDrawing = Math.min(
    sideFittingUnderDrawing(iconZone, drawingAspectRatio),
    drawingHeightAtFullWidthIn(iconZone, drawingAspectRatio),
  );
  const biggestSideForHeight = Math.max(iconZone.height * USAGE_ROW_HEIGHT_SHARE, growthLimitedByDrawing);
  return Math.min(biggestSideForHeight, iconZone.width / rowWidthInSides(slotWidths));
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

function assertDrawingAspectRatioIsPositive(drawingAspectRatio) {
  if (!(drawingAspectRatio > 0 && Number.isFinite(drawingAspectRatio))) {
    throw new Error(`The drawing aspect ratio must be a positive number, got: ${drawingAspectRatio}`);
  }
}

export function splitIconZone(iconZone, usageCount, { drawingAspectRatio, hasWrench = false }) {
  assertDrawingAspectRatioIsPositive(drawingAspectRatio);
  const slotWidths = slotWidthsInSides(usageCount, hasWrench);
  if (slotWidths.length === 0) {
    return { drawingZone: iconZone, usageBoxes: [], wrenchBox: null };
  }
  const side = sideFor(iconZone, slotWidths, drawingAspectRatio);
  const boxes = slotBoxesAlongTheBottom(iconZone, slotWidths, side);
  return {
    drawingZone: { ...iconZone, height: iconZone.height - rowHeightFor(side) },
    usageBoxes: boxes.slice(0, usageCount),
    wrenchBox: hasWrench ? boxes.at(-1) : null,
  };
}

function hasWrenchInUsageRow(spec, orientation) {
  return Boolean(spec.wrenchSize) && orientation !== COLUMNS;
}

function splitUsageZoneBesideDrawing(iconZone, usageZone, usageCount) {
  const slotWidths = usageSlotWidthsInSides(usageCount);
  const side = usageZone.width / rowWidthInSides(slotWidths);
  const centeredRowZone = { ...usageZone, y: usageZone.y + (usageZone.height - side) / 2, height: side };
  const usageBoxes = slotBoxesAlongTheBottom(centeredRowZone, slotWidths, side);
  return { drawingZone: iconZone, usageBoxes, wrenchBox: null };
}

export function splitIconZoneFor(spec, { orientation, iconZone, usageZone }) {
  if (usageZone) {
    return splitUsageZoneBesideDrawing(iconZone, usageZone, spec.usages.length);
  }
  return splitIconZone(iconZone, spec.usages.length, {
    drawingAspectRatio: aspectRatioOfHardwareIcon(spec.hardwareType),
    hasWrench: hasWrenchInUsageRow(spec, orientation),
  });
}
