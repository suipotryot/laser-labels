import { atSide, mirroredOutline, straightThreadStrokes, threadStartFor, threadStartsOf, verticalStroke } from './lyingPiece.js';
import { hexHeadEdge, hexHeadStrokes } from './hexHead.js';

const HEXAGONAL_HEAD = { radius: 0.55, chamfer: 0.08, depth: 0.6 };
const ROUND_HEAD = { radius: 0.55, depth: 0.45, rounding: 0.45 };

const BOLT = {
  endChamfer: 0.08,
  shankRadius: 0.3,
  threadOverhang: 0.07,
  threadPitch: 0.15,
  end: 3.6,
};

function roundHeadEdge(side) {
  return [
    { ...atSide(0, ROUND_HEAD.radius, side), rounding: ROUND_HEAD.rounding },
    atSide(ROUND_HEAD.depth, ROUND_HEAD.radius, side),
    atSide(ROUND_HEAD.depth, BOLT.shankRadius, side),
  ];
}

function boltEdgeWithHeadEdgeOf(headEdgeOf) {
  return (side) => [
    ...headEdgeOf(side),
    atSide(BOLT.end - BOLT.endChamfer, BOLT.shankRadius, side),
    atSide(BOLT.end, BOLT.shankRadius - BOLT.endChamfer, side),
  ];
}

function hexagonalHeadEdge(side) {
  return hexHeadEdge(HEXAGONAL_HEAD, BOLT.shankRadius, side);
}

function threadStartsAfter(head) {
  return threadStartsOf({
    fullStart: head.depth + BOLT.threadPitch,
    lastThread: BOLT.end - BOLT.endChamfer,
    pitch: BOLT.threadPitch,
  });
}

function shankThreadStrokes(head, threadLength) {
  return straightThreadStrokes(BOLT, { from: threadStartFor(threadStartsAfter(head), threadLength), to: BOLT.end - BOLT.endChamfer });
}

function drawBolt({ threadLength = 'full', roundHead = false } = {}) {
  const head = roundHead ? ROUND_HEAD : HEXAGONAL_HEAD;
  const headStrokes = roundHead ? verticalStroke(ROUND_HEAD.depth, BOLT.shankRadius) : hexHeadStrokes(HEXAGONAL_HEAD, BOLT.shankRadius);
  return {
    outline: mirroredOutline(boltEdgeWithHeadEdgeOf(roundHead ? roundHeadEdge : hexagonalHeadEdge)),
    strokes: [...headStrokes, ...shankThreadStrokes(head, threadLength)],
  };
}

export const bolt = { draw: drawBolt, thinnestDetail: HEXAGONAL_HEAD.chamfer };
