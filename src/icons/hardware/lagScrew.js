import { atSide, diagonalThreadStrokes, mirroredOutline, onAxis, threadStartFor, threadStartsOf, thinnestDetailOfThreadedShank } from './lyingPiece.js';
import { hexHeadEdge, hexHeadStrokes } from './hexHead.js';

const LAG_SCREW = {
  head: { radius: 0.55, chamfer: 0.08, depth: 0.5 },
  shankRadius: 0.22,
  threadOverhang: 0.07,
  threadPitch: 0.2,
  shankEnd: 3.7,
  end: 4.3,
};

const THREAD_START = threadStartsOf({
  fullStart: 0.7,
  lastThread: LAG_SCREW.shankEnd - LAG_SCREW.threadPitch / 2,
  pitch: LAG_SCREW.threadPitch,
});

function lagScrewEdge(side) {
  return [
    ...hexHeadEdge(LAG_SCREW.head, LAG_SCREW.shankRadius, side),
    atSide(LAG_SCREW.shankEnd, LAG_SCREW.shankRadius, side),
  ];
}

function threadedShankOf(threadLength) {
  return { ...LAG_SCREW, threadStart: threadStartFor(THREAD_START, threadLength) };
}

function drawLagScrew({ threadLength = 'full' } = {}) {
  return {
    outline: mirroredOutline(lagScrewEdge, onAxis(LAG_SCREW.end)),
    strokes: [...hexHeadStrokes(LAG_SCREW.head, LAG_SCREW.shankRadius), ...diagonalThreadStrokes(threadedShankOf(threadLength))],
  };
}

export const lagScrew = {
  draw: drawLagScrew,
  thinnestDetail: Math.min(LAG_SCREW.head.chamfer, thinnestDetailOfThreadedShank(LAG_SCREW)),
};
