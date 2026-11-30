import { polygonWithRoundedCorners, solid } from '../contours.js';
import { straightThreadStrokes, threadStartFor, threadStartsOf } from './lyingPiece.js';

const SQUARE_HOOK = {
  wireRadius: 0.15,
  legLength: 1,
  outerBendRounding: 0.1,
  legTipRounding: 0.05,
  chamfer: 0.06,
  threadOverhang: 0.05,
  threadPitch: 0.14,
  end: 4.3,
};

const LEG_WIDTH = 2 * SQUARE_HOOK.wireRadius;

function squareHookCorners() {
  const { wireRadius, legLength, outerBendRounding, legTipRounding, chamfer, end } = SQUARE_HOOK;
  return [
    { x: 0, y: wireRadius, rounding: outerBendRounding },
    { x: end - chamfer, y: wireRadius },
    { x: end, y: wireRadius - chamfer },
    { x: end, y: -wireRadius + chamfer },
    { x: end - chamfer, y: -wireRadius },
    { x: LEG_WIDTH, y: -wireRadius },
    { x: LEG_WIDTH, y: -legLength, rounding: legTipRounding },
    { x: 0, y: -legLength, rounding: legTipRounding },
  ];
}

const ROD = { shankRadius: SQUARE_HOOK.wireRadius, threadOverhang: SQUARE_HOOK.threadOverhang, threadPitch: SQUARE_HOOK.threadPitch };

const LAST_THREAD = SQUARE_HOOK.end - 2 * SQUARE_HOOK.chamfer;

const THREAD_START = threadStartsOf({
  fullStart: LEG_WIDTH + SQUARE_HOOK.threadPitch,
  lastThread: LAST_THREAD,
  pitch: SQUARE_HOOK.threadPitch,
});

function rodThreadStrokes(threadLength) {
  return straightThreadStrokes(ROD, { from: threadStartFor(THREAD_START, threadLength), to: LAST_THREAD });
}

function drawSquareHook({ threadLength = 'full' } = {}) {
  return { outline: solid(polygonWithRoundedCorners(squareHookCorners())), strokes: rodThreadStrokes(threadLength) };
}

export const squareHook = { draw: drawSquareHook, thinnestDetail: SQUARE_HOOK.chamfer };
