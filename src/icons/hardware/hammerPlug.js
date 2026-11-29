import { polyline } from '../contours.js';
import {
  atSide,
  diagonalThreadStrokes,
  mirroredOutline,
  repeatedPositions,
  thinnestDetailOfThreadedShank,
  verticalStroke,
} from './lyingPiece.js';

const HAMMER_PLUG = {
  headRadius: 0.33,
  headDepth: 0.2,
  shankRadius: 0.15,
  threadOverhang: 0.07,
  threadStart: 0.3,
  threadPitch: 0.2,
  shankEnd: 2,
  collarStart: 2.08,
  collarEnd: 2.33,
  collarRadius: 0.57,
  collarFrontRounding: 0.15,
  collarBackRounding: 0.08,
  sleeveRadius: 0.27,
  endRounding: 0.05,
  end: 4.9,
};

const ZIGZAG = { start: 2.84, firstTooth: 3.1, toothWidth: 0.15, toothHeight: 0.1, toothCount: 4, end: 4.85 };

function screwEdge(side) {
  return [
    atSide(0, HAMMER_PLUG.headRadius, side),
    atSide(HAMMER_PLUG.headDepth, HAMMER_PLUG.shankRadius, side),
    atSide(HAMMER_PLUG.collarStart, HAMMER_PLUG.shankRadius, side),
  ];
}

function collarEdge(side) {
  return [
    { ...atSide(HAMMER_PLUG.collarStart, HAMMER_PLUG.collarRadius, side), rounding: HAMMER_PLUG.collarFrontRounding },
    { ...atSide(HAMMER_PLUG.collarEnd, HAMMER_PLUG.collarRadius, side), rounding: HAMMER_PLUG.collarBackRounding },
    atSide(HAMMER_PLUG.collarEnd, HAMMER_PLUG.sleeveRadius, side),
  ];
}

function hammerPlugEdge(side) {
  return [
    ...screwEdge(side),
    ...collarEdge(side),
    { ...atSide(HAMMER_PLUG.end, HAMMER_PLUG.sleeveRadius, side), rounding: HAMMER_PLUG.endRounding },
  ];
}

function zigzagSlit() {
  const teeth = repeatedPositions({ from: ZIGZAG.firstTooth, pitch: 2 * ZIGZAG.toothWidth, count: ZIGZAG.toothCount })
    .flatMap((toothStart) => [
      { x: toothStart + ZIGZAG.toothWidth / 2, y: -ZIGZAG.toothHeight },
      { x: toothStart + ZIGZAG.toothWidth * 1.5, y: ZIGZAG.toothHeight },
    ]);
  const lastTooth = teeth.at(-1);
  return polyline([{ x: ZIGZAG.start, y: 0 }, { x: ZIGZAG.firstTooth, y: 0 }, ...teeth, { x: lastTooth.x + ZIGZAG.toothWidth / 2, y: 0 }, { x: ZIGZAG.end, y: 0 }]);
}

function drawHammerPlug() {
  return {
    outline: mirroredOutline(hammerPlugEdge),
    strokes: [
      ...verticalStroke(HAMMER_PLUG.headDepth, HAMMER_PLUG.shankRadius),
      ...diagonalThreadStrokes(HAMMER_PLUG),
      ...verticalStroke(HAMMER_PLUG.collarStart, HAMMER_PLUG.shankRadius),
      ...verticalStroke(HAMMER_PLUG.collarEnd, HAMMER_PLUG.sleeveRadius),
      ...zigzagSlit(),
    ],
  };
}

function thinnestDetailOfHammerPlug() {
  const collarStep = HAMMER_PLUG.collarRadius - HAMMER_PLUG.sleeveRadius;
  return Math.min(thinnestDetailOfThreadedShank(HAMMER_PLUG), collarStep);
}

export const hammerPlug = { draw: drawHammerPlug, thinnestDetail: thinnestDetailOfHammerPlug() };
