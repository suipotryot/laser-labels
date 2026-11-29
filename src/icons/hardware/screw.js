import {
  atSide,
  diagonalThreadStrokes,
  mirroredOutline,
  onAxis,
  thinnestDetailOfThreadedShank,
  threadStartFor,
  verticalStroke,
} from './lyingPiece.js';

const THREAD_START = { partial: 1.2, full: 0.6 };

const SCREW = {
  headRadius: 0.5,
  headDepth: 0.32,
  shankRadius: 0.22,
  threadOverhang: 0.07,
  threadPitch: 0.2,
  shankEnd: 3.5,
  end: 4,
};

function screwEdge(side) {
  return [
    atSide(0, SCREW.headRadius, side),
    atSide(SCREW.headDepth, SCREW.shankRadius, side),
    atSide(SCREW.shankEnd, SCREW.shankRadius, side),
  ];
}

function drawScrew(thread = 'partial') {
  return {
    outline: mirroredOutline(screwEdge, onAxis(SCREW.end)),
    strokes: [...verticalStroke(SCREW.headDepth, SCREW.shankRadius), ...diagonalThreadStrokes({ ...SCREW, threadStart: threadStartFor(THREAD_START, thread) })],
  };
}

export const screw = { draw: drawScrew, thinnestDetail: thinnestDetailOfThreadedShank(SCREW) };
