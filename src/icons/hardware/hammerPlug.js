import { atSide, mirroredHorizontalStrokes, mirroredOutline, verticalStroke } from './lyingPiece.js';

const HAMMER_PLUG = {
  collarRadius: 0.42,
  collarDepth: 0.16,
  collarRounding: 0.05,
  bodyRadius: 0.27,
  endRounding: 0.1,
  pinRadius: 0.09,
  pinEnd: 2.6,
  slitRadius: 0.18,
  slitStart: 1.7,
  end: 3,
};

function hammerPlugEdge(side) {
  return [
    { ...atSide(0, HAMMER_PLUG.collarRadius, side), rounding: HAMMER_PLUG.collarRounding },
    { ...atSide(HAMMER_PLUG.collarDepth, HAMMER_PLUG.collarRadius, side), rounding: HAMMER_PLUG.collarRounding },
    atSide(HAMMER_PLUG.collarDepth, HAMMER_PLUG.bodyRadius, side),
    { ...atSide(HAMMER_PLUG.end, HAMMER_PLUG.bodyRadius, side), rounding: HAMMER_PLUG.endRounding },
  ];
}

function pinStrokes() {
  return [
    ...mirroredHorizontalStrokes({ from: HAMMER_PLUG.collarDepth, to: HAMMER_PLUG.pinEnd, distanceFromAxis: HAMMER_PLUG.pinRadius }),
    ...verticalStroke(HAMMER_PLUG.pinEnd, HAMMER_PLUG.pinRadius),
  ];
}

function expansionSlits() {
  return mirroredHorizontalStrokes({
    from: HAMMER_PLUG.slitStart,
    to: HAMMER_PLUG.end - HAMMER_PLUG.endRounding,
    distanceFromAxis: HAMMER_PLUG.slitRadius,
  });
}

function drawHammerPlug() {
  return {
    outline: mirroredOutline(hammerPlugEdge),
    strokes: [...verticalStroke(HAMMER_PLUG.collarDepth, HAMMER_PLUG.bodyRadius), ...pinStrokes(), ...expansionSlits()],
  };
}

function thinnestDetailOfHammerPlug() {
  const gapBetweenPinAndSlits = HAMMER_PLUG.slitRadius - HAMMER_PLUG.pinRadius;
  const wallOutsideSlits = HAMMER_PLUG.bodyRadius - HAMMER_PLUG.slitRadius;
  const collarStep = HAMMER_PLUG.collarRadius - HAMMER_PLUG.bodyRadius;
  const collarFlat = HAMMER_PLUG.collarDepth - 2 * HAMMER_PLUG.collarRounding;
  return Math.min(gapBetweenPinAndSlits, wallOutsideSlits, collarStep, collarFlat);
}

export const hammerPlug = { draw: drawHammerPlug, thinnestDetail: thinnestDetailOfHammerPlug() };
