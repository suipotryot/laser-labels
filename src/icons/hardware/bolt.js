import { atSide, mirroredOutline, straightThreadStrokes, threadStartFor, threadStartsOf } from './lyingPiece.js';
import { hexHeadEdge, hexHeadStrokes } from './hexHead.js';

const BOLT = {
  head: { radius: 0.55, chamfer: 0.08, depth: 0.6 },
  endChamfer: 0.08,
  shankRadius: 0.3,
  threadOverhang: 0.07,
  threadPitch: 0.15,
  end: 3.6,
};

function boltEdge(side) {
  return [
    ...hexHeadEdge(BOLT.head, BOLT.shankRadius, side),
    atSide(BOLT.end - BOLT.endChamfer, BOLT.shankRadius, side),
    atSide(BOLT.end, BOLT.shankRadius - BOLT.endChamfer, side),
  ];
}

const THREAD_START = threadStartsOf({
  fullStart: BOLT.head.depth + BOLT.threadPitch,
  lastThread: BOLT.end - BOLT.endChamfer,
  pitch: BOLT.threadPitch,
});

function shankThreadStrokes(threadLength) {
  return straightThreadStrokes(BOLT, { from: threadStartFor(THREAD_START, threadLength), to: BOLT.end - BOLT.endChamfer });
}

function drawBolt({ threadLength = 'full' } = {}) {
  const strokes = [...hexHeadStrokes(BOLT.head, BOLT.shankRadius), ...shankThreadStrokes(threadLength)];
  return { outline: mirroredOutline(boltEdge), strokes };
}

export const bolt = { draw: drawBolt, thinnestDetail: BOLT.head.chamfer };
