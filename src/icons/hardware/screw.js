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
  headDepth: 0.32,
  shankRadius: 0.22,
  threadOverhang: 0.07,
  threadPitch: 0.2,
  shankEnd: 3.5,
  end: 4,
};

const THREAD_START = threadStartsOf({ fullStart: 0.6, lastThread: SCREW.shankEnd - SCREW.threadPitch / 2, pitch: SCREW.threadPitch });

function screwEdge(side) {
  return [
    atSide(0, SCREW.headRadius, side),
    atSide(SCREW.headDepth, SCREW.shankRadius, side),
    atSide(SCREW.shankEnd, SCREW.shankRadius, side),
  ];
}

function threadedShankOf(threadLength) {
  return { ...SCREW, threadStart: threadStartFor(THREAD_START, threadLength) };
}

function drawScrew({ threadLength = 'full' } = {}) {
  return {
    outline: mirroredOutline(screwEdge, onAxis(SCREW.end)),
    strokes: [...verticalStroke(SCREW.headDepth, SCREW.shankRadius), ...diagonalThreadStrokes(threadedShankOf(threadLength))],
  };
}

export const screw = { draw: drawScrew, thinnestDetail: thinnestDetailOfThreadedShank(SCREW) };
