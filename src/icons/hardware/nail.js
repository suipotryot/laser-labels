import { polyline, quadraticCurve } from '../contours.js';
import { BOTTOM, TOP, atSide, mirroredOutline, onAxis, repeatedPositions, verticalStroke } from './lyingPiece.js';

const NAIL = {
  headRadius: 0.5,
  lostHeadRadius: 0.18,
  headDepth: 0.1,
  headRounding: 0.04,
  shankRadius: 0.1,
  notchCount: 6,
  bevelStart: 3.85,
  shankEnd: 4,
  bevelPoint: 4.35,
  end: 4.7,
};

function nailEdgeWithHeadOf(headRadius) {
  return (side) => [
    { ...atSide(0, headRadius, side), rounding: NAIL.headRounding },
    { ...atSide(NAIL.headDepth, headRadius, side), rounding: NAIL.headRounding },
    atSide(NAIL.headDepth, NAIL.shankRadius, side),
    atSide(NAIL.shankEnd, NAIL.shankRadius, side),
  ];
}

function gripNotches() {
  const firstThirdOfShank = (NAIL.shankEnd - NAIL.headDepth) / 3;
  const notchSpacing = firstThirdOfShank / (NAIL.notchCount + 1);
  return repeatedPositions({ from: NAIL.headDepth + notchSpacing, pitch: notchSpacing, count: NAIL.notchCount })
    .flatMap((x) => polyline([atSide(x, NAIL.shankRadius, TOP), onAxis(x)]));
}

function tipBevel() {
  const bevelBendAt = (side) => atSide(NAIL.shankEnd, NAIL.shankRadius / 2, side);
  return [
    { type: 'M', ...atSide(NAIL.bevelStart, NAIL.shankRadius, TOP) },
    quadraticCurve(bevelBendAt(TOP), onAxis(NAIL.bevelPoint)),
    quadraticCurve(bevelBendAt(BOTTOM), atSide(NAIL.bevelStart, NAIL.shankRadius, BOTTOM)),
  ];
}

function drawNail({ lostHead = false } = {}) {
  const headRadius = lostHead ? NAIL.lostHeadRadius : NAIL.headRadius;
  return {
    outline: mirroredOutline(nailEdgeWithHeadOf(headRadius), onAxis(NAIL.end)),
    strokes: [...verticalStroke(NAIL.headDepth, NAIL.shankRadius), ...gripNotches(), ...tipBevel()],
  };
}

function thinnestDetailOfNail({ lostHead = false } = {}) {
  const lostHeadStep = NAIL.lostHeadRadius - NAIL.shankRadius;
  return lostHead ? Math.min(NAIL.headDepth, lostHeadStep) : NAIL.headDepth;
}

export const nail = { draw: drawNail, thinnestDetailFor: thinnestDetailOfNail };
