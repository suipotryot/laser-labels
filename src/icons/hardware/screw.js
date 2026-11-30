import {
  atSide,
  diagonalThreadStrokes,
  mirroredOutline,
  onAxis,
  thinnestDetailOfThreadedShank,
  threadStartFor,
  threadStartsOf,
  verticalStroke,
} from './lyingPiece.js';

const SCREW = {
  headRadius: 0.5,
  shankRadius: 0.22,
  threadOverhang: 0.07,
  threadPitch: 0.2,
  shankEnd: 3.5,
  end: 4,
};

const THREAD_START = threadStartsOf({ fullStart: 0.6, lastThread: SCREW.shankEnd - SCREW.threadPitch / 2, pitch: SCREW.threadPitch });

const COUNTERSUNK_HEAD_DEPTH = 0.32;
const ROUND_HEAD_DEPTH = 0.4;

function countersunkHeadEdge(side) {
  return [
    atSide(0, SCREW.headRadius, side),
    atSide(COUNTERSUNK_HEAD_DEPTH, SCREW.shankRadius, side),
  ];
}

function roundHeadEdge(side) {
  return [
    { ...atSide(0, SCREW.headRadius, side), rounding: ROUND_HEAD_DEPTH },
    atSide(ROUND_HEAD_DEPTH, SCREW.headRadius, side),
    atSide(ROUND_HEAD_DEPTH, SCREW.shankRadius, side),
  ];
}

const COUNTERSUNK_HEAD = { depth: COUNTERSUNK_HEAD_DEPTH, edgeOf: countersunkHeadEdge };
const ROUND_HEAD = { depth: ROUND_HEAD_DEPTH, edgeOf: roundHeadEdge };

function screwEdgeFor(head) {
  return (side) => [...head.edgeOf(side), atSide(SCREW.shankEnd, SCREW.shankRadius, side)];
}

function threadedShankOf(threadLength) {
  return { ...SCREW, threadStart: threadStartFor(THREAD_START, threadLength) };
}

function drawScrew({ threadLength = 'full', roundHead = false } = {}) {
  const head = roundHead ? ROUND_HEAD : COUNTERSUNK_HEAD;
  return {
    outline: mirroredOutline(screwEdgeFor(head), onAxis(SCREW.end)),
    strokes: [...verticalStroke(head.depth, SCREW.shankRadius), ...diagonalThreadStrokes(threadedShankOf(threadLength))],
  };
}

export const screw = { draw: drawScrew, thinnestDetail: thinnestDetailOfThreadedShank(SCREW) };
