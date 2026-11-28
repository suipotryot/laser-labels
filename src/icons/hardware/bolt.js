import { atSide, mirroredOutline, straightThreadStrokes } from './lyingPiece.js';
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

function shankThreadStrokes() {
  return straightThreadStrokes(BOLT, { from: BOLT.head.depth + BOLT.threadPitch, to: BOLT.end - BOLT.endChamfer });
}

function drawBolt() {
  const strokes = [...hexHeadStrokes(BOLT.head, BOLT.shankRadius), ...shankThreadStrokes()];
  return { outline: mirroredOutline(boltEdge), strokes };
}

export const bolt = { draw: drawBolt, thinnestDetail: BOLT.head.chamfer };
