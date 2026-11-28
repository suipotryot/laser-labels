import { mirroredHorizontalStrokes, mirroredOutline, atSide, verticalStroke } from './lyingPiece.js';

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

const GAP_AROUND_PIN_AND_SLITS = HAMMER_PLUG.slitRadius - HAMMER_PLUG.pinRadius;

function hammerPlugEdge(side) {
  return [
    { ...atSide(0, HAMMER_PLUG.collarRadius, side), rounding: HAMMER_PLUG.collarRounding },
    { ...atSide(HAMMER_PLUG.collarDepth, HAMMER_PLUG.collarRadius, side), rounding: HAMMER_PLUG.collarRounding },
    atSide(HAMMER_PLUG.collarDepth, HAMMER_PLUG.bodyRadius, side),
    { ...atSide(HAMMER_PLUG.end, HAMMER_PLUG.bodyRadius, side), rounding: HAMMER_PLUG.endRounding },
  ];
}

function pin() {
  return [
    ...mirroredHorizontalStrokes({ from: HAMMER_PLUG.collarDepth, to: HAMMER_PLUG.pinEnd, distanceFromAxis: HAMMER_PLUG.pinRadius }),
    ...verticalStroke(HAMMER_PLUG.pinEnd, HAMMER_PLUG.pinRadius),
  ];
}

function expansionSlits() {
  return mirroredHorizontalStrokes({ from: HAMMER_PLUG.slitStart, to: HAMMER_PLUG.end - HAMMER_PLUG.endRounding, distanceFromAxis: HAMMER_PLUG.slitRadius });
}

function drawHammerPlug() {
  return {
    outline: mirroredOutline(hammerPlugEdge),
    strokes: [...verticalStroke(HAMMER_PLUG.collarDepth, HAMMER_PLUG.bodyRadius), ...pin(), ...expansionSlits()],
  };
}

export const hammerPlug = {
  draw: drawHammerPlug,
  thinnestDetail: Math.min(GAP_AROUND_PIN_AND_SLITS, HAMMER_PLUG.bodyRadius - HAMMER_PLUG.slitRadius, HAMMER_PLUG.collarRadius - HAMMER_PLUG.bodyRadius),
};
