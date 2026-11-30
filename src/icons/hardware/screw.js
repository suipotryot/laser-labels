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

const COUNTERSUNK_HEAD = { radius: 0.5, depth: 0.32 };
const ROUND_HEAD = { radius: 0.5, depth: 0.4, rounding: 0.4 };

const SCREW = {
  shankRadius: 0.22,
  threadOverhang: 0.07,
  threadPitch: 0.2,
  shankEnd: 3.5,
  end: 4,
};

const THREAD_START = threadStartsOf({ fullStart: 0.6, lastThread: SCREW.shankEnd - SCREW.threadPitch / 2, pitch: SCREW.threadPitch });

function headEdge(head, side) {
  return [
    { ...atSide(0, head.radius, side), rounding: head.rounding },
    ...(head.rounding ? [atSide(head.depth, head.radius, side)] : []),
    atSide(head.depth, SCREW.shankRadius, side),
  ];
}

function screwEdgeWithHeadOf(head) {
  return (side) => [...headEdge(head, side), atSide(SCREW.shankEnd, SCREW.shankRadius, side)];
}

function threadedShankOf(threadLength) {
  return { ...SCREW, threadStart: threadStartFor(THREAD_START, threadLength) };
}

function drawScrew({ threadLength = 'full', roundHead = false } = {}) {
  const head = roundHead ? ROUND_HEAD : COUNTERSUNK_HEAD;
  return {
    outline: mirroredOutline(screwEdgeWithHeadOf(head), onAxis(SCREW.end)),
    strokes: [...verticalStroke(head.depth, SCREW.shankRadius), ...diagonalThreadStrokes(threadedShankOf(threadLength))],
  };
}

export const screw = { draw: drawScrew, thinnestDetail: thinnestDetailOfThreadedShank(SCREW) };
