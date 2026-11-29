import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawWrenchIcon } from '../../src/icons/wrenchIcon.js';
import { circle, solid } from '../../src/icons/contours.js';
import { FLOATING_POINT_TOLERANCE, contoursOf, cornersOf, isAlmostEqual, onCurvePointsOf, windingOf } from './helpers/geometry.js';

const MINIMUM_HANDLE_OPENING = 0.3;
const MAXIMUM_HANDLE_OPENING = 0.5;
const LOWER_LEFT_DIRECTION = { x: -Math.SQRT1_2, y: Math.SQRT1_2 };

function distanceFromCenter({ x, y }) {
  return Math.hypot(x, y);
}

function isOnTheRim(point) {
  return isAlmostEqual(distanceFromCenter(point), 1);
}

function distanceBetween(from, to) {
  return Math.hypot(to.x - from.x, to.y - from.y);
}

function distinctPointsOf(points) {
  return points.filter((point, index) => !points.slice(0, index).some((earlier) => distanceBetween(earlier, point) < FLOATING_POINT_TOLERANCE));
}

function angleFromTheLowerLeft({ x, y }) {
  return Math.acos((x * LOWER_LEFT_DIRECTION.x + y * LOWER_LEFT_DIRECTION.y) / Math.hypot(x, y));
}

function farthestCornerInsideTheDisc(contour) {
  return cornersOf(contour)
    .filter((corner) => !isOnTheRim(corner))
    .reduce((farthest, corner) => (distanceFromCenter(corner) > distanceFromCenter(farthest) ? corner : farthest));
}

describe('drawWrenchIcon', () => {
  it('should draw a single contour, the disc with the head of a wrench cut out of it', () => {
    assert.equal(contoursOf(drawWrenchIcon()).length, 1);
  });

  it('should wind the contour like a solid disc so that the wrench stays hollow once filled', () => {
    const [contour] = contoursOf(drawWrenchIcon());
    const [disc] = contoursOf(solid(circle(1)));

    assert.equal(windingOf(contour), windingOf(disc));
  });

  it('should keep the drawing inside the unit disc', () => {
    const [contour] = contoursOf(drawWrenchIcon());

    assert.ok(cornersOf(contour).every((corner) => distanceFromCenter(corner) <= 1 + FLOATING_POINT_TOLERANCE));
  });

  it('should point the jaw of the wrench towards the upper right', () => {
    const [contour] = contoursOf(drawWrenchIcon());

    const jawTip = farthestCornerInsideTheDisc(contour);
    assert.ok(jawTip.x > 0 && jawTip.y < 0, 'the jaw does not point towards the upper right');
  });

  it('should leave the rim open towards the lower left, with an opening wide enough for the handle', () => {
    const [contour] = contoursOf(drawWrenchIcon());

    const rimPoints = distinctPointsOf(onCurvePointsOf(contour).filter(isOnTheRim));
    const nearestOffset = Math.min(...rimPoints.map(angleFromTheLowerLeft));
    const rimEnds = rimPoints.filter((point) => isAlmostEqual(angleFromTheLowerLeft(point), nearestOffset));
    assert.equal(rimEnds.length, 2, 'the rim does not end on both sides of the handle');
    assert.ok(distanceBetween(...rimEnds) >= MINIMUM_HANDLE_OPENING, 'the handle is too narrow');
    assert.ok(distanceBetween(...rimEnds) <= MAXIMUM_HANDLE_OPENING, 'the handle is too wide');
  });

  it('should tilt the wrench by a half quarter turn, so that it is symmetric about the diagonal of the upper right', () => {
    const [contour] = contoursOf(drawWrenchIcon());

    const points = onCurvePointsOf(contour);
    const hasMirrorImageAcrossTheDiagonal = ({ x, y }) => points.some((other) => Math.hypot(other.x + y, other.y + x) < 1e-6);
    assert.ok(points.every(hasMirrorImageAcrossTheDiagonal), 'the wrench is not tilted at 45 degrees');
  });
});
