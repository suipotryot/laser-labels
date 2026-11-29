import { FULL_TURN, QUARTER_TURN, arc, circle, closed, hollow, pointOnCircle, polyline, solid } from './contours.js';

const UNIT_DISC_RADIUS = 1;
const TILT = QUARTER_TURN / 2;
const ALONG = { x: Math.sin(TILT), y: -Math.cos(TILT) };
const ACROSS = { x: Math.cos(TILT), y: Math.sin(TILT) };
const HEAD = { center: 0.45, radius: 0.42, notchHalfWidth: 0.17, notchBottom: 0.38 };
const HANDLE = { halfWidth: 0.12, capCenter: -0.66 };

function pointAt(across, along) {
  return { x: across * ACROSS.x + along * ALONG.x, y: across * ACROSS.y + along * ALONG.y };
}

function angleOf(center, point) {
  return Math.atan2(-(point.y - center.y), point.x - center.x);
}

function counterclockwiseSweepOf(sweep) {
  return ((sweep % FULL_TURN) + FULL_TURN) % FULL_TURN;
}

function arcBetween({ center, radius }, from, to, passingThrough) {
  const fromAngle = angleOf(center, from);
  const counterclockwiseSweep = counterclockwiseSweepOf(angleOf(center, to) - fromAngle);
  const candidateSweeps = [counterclockwiseSweep, counterclockwiseSweep - FULL_TURN];
  const distanceToTarget = (sweep) => Math.hypot(
    pointOnCircle({ center, radius }, fromAngle + sweep / 2).x - passingThrough.x,
    pointOnCircle({ center, radius }, fromAngle + sweep / 2).y - passingThrough.y,
  );
  const sweep = candidateSweeps.reduce((best, candidate) => (distanceToTarget(candidate) < distanceToTarget(best) ? candidate : best));
  return arc({ center, radius, fromAngle, toAngle: fromAngle + sweep });
}

function notchEdgeOnHead(side) {
  return pointAt(side * HEAD.notchHalfWidth, HEAD.center + Math.sqrt(HEAD.radius ** 2 - HEAD.notchHalfWidth ** 2));
}

function handleRootOnHead(side) {
  return pointAt(side * HANDLE.halfWidth, HEAD.center - Math.sqrt(HEAD.radius ** 2 - HANDLE.halfWidth ** 2));
}

function sideOfHead(side, from, to) {
  const head = { center: pointAt(0, HEAD.center), radius: HEAD.radius };
  return arcBetween(head, from, to, pointAt(side * HEAD.radius, HEAD.center));
}

function roundedHandleEnd() {
  const cap = { center: pointAt(0, HANDLE.capCenter), radius: HANDLE.halfWidth };
  const bottom = pointAt(0, HANDLE.capCenter - HANDLE.halfWidth);
  return arcBetween(cap, pointAt(-HANDLE.halfWidth, HANDLE.capCenter), pointAt(HANDLE.halfWidth, HANDLE.capCenter), bottom);
}

function wrench() {
  const left = -1;
  const right = 1;
  return closed([
    ...polyline([notchEdgeOnHead(right), pointAt(HEAD.notchHalfWidth, HEAD.notchBottom), pointAt(-HEAD.notchHalfWidth, HEAD.notchBottom), notchEdgeOnHead(left)]),
    ...sideOfHead(left, notchEdgeOnHead(left), handleRootOnHead(left)),
    { type: 'L', ...pointAt(-HANDLE.halfWidth, HANDLE.capCenter) },
    ...roundedHandleEnd(),
    { type: 'L', ...handleRootOnHead(right) },
    ...sideOfHead(right, handleRootOnHead(right), notchEdgeOnHead(right)),
  ]);
}

export function drawWrenchIcon() {
  return [...solid(circle(UNIT_DISC_RADIUS)), ...hollow(wrench())];
}
