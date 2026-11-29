import { QUARTER_TURN, circle, hollow, polygonWithRoundedCorners, solid } from './contours.js';

const UNIT_DISC_RADIUS = 1;
const WRENCH_TILT = QUARTER_TURN / 2;
const JAW = { halfWidth: 0.34, top: -0.78, notchHalfWidth: 0.17, notchBottom: -0.36, neckBottom: -0.42 };
const HANDLE = { halfWidth: 0.13, top: -0.12, bottom: 0.76, rounding: 0.06 };

function uprightWrenchCorners() {
  return [
    { x: -JAW.halfWidth, y: JAW.top },
    { x: -JAW.notchHalfWidth, y: JAW.top },
    { x: -JAW.notchHalfWidth, y: JAW.notchBottom },
    { x: JAW.notchHalfWidth, y: JAW.notchBottom },
    { x: JAW.notchHalfWidth, y: JAW.top },
    { x: JAW.halfWidth, y: JAW.top },
    { x: JAW.halfWidth, y: JAW.neckBottom },
    { x: HANDLE.halfWidth, y: HANDLE.top },
    { x: HANDLE.halfWidth, y: HANDLE.bottom, rounding: HANDLE.rounding },
    { x: -HANDLE.halfWidth, y: HANDLE.bottom, rounding: HANDLE.rounding },
    { x: -HANDLE.halfWidth, y: HANDLE.top },
    { x: -JAW.halfWidth, y: JAW.neckBottom },
  ];
}

function tilted({ x, y, ...others }) {
  const cosine = Math.cos(WRENCH_TILT);
  const sine = Math.sin(WRENCH_TILT);
  return { ...others, x: x * cosine - y * sine, y: x * sine + y * cosine };
}

function tiltedWrench() {
  return polygonWithRoundedCorners(uprightWrenchCorners().map(tilted));
}

export function drawWrenchIcon() {
  return [...solid(circle(UNIT_DISC_RADIUS)), ...hollow(tiltedWrench())];
}

export function thinnestWrenchDetailPerRadius() {
  const rim = UNIT_DISC_RADIUS - Math.hypot(JAW.halfWidth, JAW.top);
  return Math.min(rim, JAW.halfWidth - JAW.notchHalfWidth, 2 * HANDLE.halfWidth, 2 * JAW.notchHalfWidth);
}
