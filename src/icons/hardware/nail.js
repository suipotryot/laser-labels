import { polyline, quadraticCurve } from '../contours.js';
import { BOTTOM, TOP, atSide, mirroredOutline, onAxis, repeatedPositions, verticalStroke } from './lyingPiece.js';

const USUAL_HEAD = { radius: 0.5, depth: 0.1 };
const LOST_HEAD = { radius: 0.18, depth: 0.3 };

const NAIL = {
  headRounding: 0.04,
  shankRadius: 0.1,
  notchCount: 6,
  bevelStart: 3.85,
  shankEnd: 4,
  bevelPoint: 4.35,
  end: 4.7,
};

function nailEdgeWithHeadOf(head) {
  return (side) => [
    { ...atSide(0, head.radius, side), rounding: NAIL.headRounding },
    { ...atSide(head.depth, head.radius, side), rounding: NAIL.headRounding },
    atSide(head.depth, NAIL.shankRadius, side),
    atSide(NAIL.shankEnd, NAIL.shankRadius, side),
  ];
}

function gripNotches(head) {
  const firstThirdOfShank = (NAIL.shankEnd - head.depth) / 3;
  const notchSpacing = firstThirdOfShank / (NAIL.notchCount + 1);
  return repeatedPositions({ from: head.depth + notchSpacing, pitch: notchSpacing, count: NAIL.notchCount })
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
  const head = lostHead ? LOST_HEAD : USUAL_HEAD;
  return {
    outline: mirroredOutline(nailEdgeWithHeadOf(head), onAxis(NAIL.end)),
    strokes: [...verticalStroke(head.depth, NAIL.shankRadius), ...gripNotches(head), ...tipBevel()],
  };
}

function thinnestDetailOfNail({ lostHead = false } = {}) {
  const lostHeadStep = LOST_HEAD.radius - NAIL.shankRadius;
  return lostHead ? Math.min(LOST_HEAD.depth, lostHeadStep) : USUAL_HEAD.depth;
}

export const nail = { draw: drawNail, thinnestDetailFor: thinnestDetailOfNail };
