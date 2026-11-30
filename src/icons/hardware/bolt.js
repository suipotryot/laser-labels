import { atSide, mirroredOutline, straightThreadStrokes, threadStartFor, threadStartsOf, verticalStroke } from './lyingPiece.js';
import { hexHeadEdge, hexHeadStrokes } from './hexHead.js';

const BOLT = {
  endChamfer: 0.08,
  shankRadius: 0.3,
  threadOverhang: 0.07,
  threadPitch: 0.15,
  end: 3.6,
};

const HEXAGONAL_HEAD = { radius: 0.55, chamfer: 0.08, depth: 0.6 };
const ROUND_HEAD = { radius: 0.55, depth: 0.45 };

function hexagonalHead() {
  return {
    depth: HEXAGONAL_HEAD.depth,
    edgeOf: (side) => hexHeadEdge(HEXAGONAL_HEAD, BOLT.shankRadius, side),
    strokes: hexHeadStrokes(HEXAGONAL_HEAD, BOLT.shankRadius),
  };
}

function domedHeadEdge(side) {
  return [
    { ...atSide(0, ROUND_HEAD.radius, side), rounding: ROUND_HEAD.depth },
    atSide(ROUND_HEAD.depth, ROUND_HEAD.radius, side),
    atSide(ROUND_HEAD.depth, BOLT.shankRadius, side),
  ];
}

function domedHead() {
  return {
    depth: ROUND_HEAD.depth,
    edgeOf: domedHeadEdge,
    strokes: verticalStroke(ROUND_HEAD.depth, BOLT.shankRadius),
  };
}

function boltEdgeFor(head) {
  return (side) => [
    ...head.edgeOf(side),
    atSide(BOLT.end - BOLT.endChamfer, BOLT.shankRadius, side),
    atSide(BOLT.end, BOLT.shankRadius - BOLT.endChamfer, side),
  ];
}

function threadStartsBelow(headDepth) {
  return threadStartsOf({
    fullStart: headDepth + BOLT.threadPitch,
    lastThread: BOLT.end - BOLT.endChamfer,
    pitch: BOLT.threadPitch,
  });
}

function shankThreadStrokes(headDepth, threadLength) {
  const from = threadStartFor(threadStartsBelow(headDepth), threadLength);
  return straightThreadStrokes(BOLT, { from, to: BOLT.end - BOLT.endChamfer });
}

function drawBolt({ threadLength = 'full', roundHead = false } = {}) {
  const head = roundHead ? domedHead() : hexagonalHead();
  return {
    outline: mirroredOutline(boltEdgeFor(head)),
    strokes: [...head.strokes, ...shankThreadStrokes(head.depth, threadLength)],
  };
}

export const bolt = { draw: drawBolt, thinnestDetail: HEXAGONAL_HEAD.chamfer };
