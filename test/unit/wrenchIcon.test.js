import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawWrenchIcon } from '../../src/icons/wrenchIcon.js';
import { FLOATING_POINT_TOLERANCE, contoursOf, cornersOf, onCurvePointsOf, windingOf } from './helpers/geometry.js';

function distanceFromCenter({ x, y }) {
  return Math.hypot(x, y);
}

function farthestCornerOf(contour) {
  return cornersOf(contour).reduce((farthest, corner) => (distanceFromCenter(corner) > distanceFromCenter(farthest) ? corner : farthest));
}

describe('drawWrenchIcon', () => {
  it('should draw a disc with one wrench cut out of it', () => {
    const contours = contoursOf(drawWrenchIcon());

    assert.equal(contours.length, 2);
  });

  it('should wind the wrench opposite to the disc so that it stays hollow once filled', () => {
    const [disc, wrench] = contoursOf(drawWrenchIcon());

    assert.notEqual(windingOf(wrench), windingOf(disc));
  });

  it('should keep the wrench inside the unit disc', () => {
    const [, wrench] = contoursOf(drawWrenchIcon());

    assert.ok(cornersOf(wrench).every((corner) => distanceFromCenter(corner) <= 1 + FLOATING_POINT_TOLERANCE));
  });

  it('should point the jaw of the wrench towards the upper right', () => {
    const [, wrench] = contoursOf(drawWrenchIcon());

    const jawTip = farthestCornerOf(wrench);
    assert.ok(jawTip.x > 0 && jawTip.y < 0, 'the jaw does not point towards the upper right');
  });

  it('should tilt the wrench by a half quarter turn, so that it is symmetric about the diagonal of the upper right', () => {
    const [, wrench] = contoursOf(drawWrenchIcon());

    const points = onCurvePointsOf(wrench);
    const hasMirrorImageAcrossTheDiagonal = ({ x, y }) => points.some((other) => Math.hypot(other.x + y, other.y + x) < 1e-6);
    assert.ok(points.every(hasMirrorImageAcrossTheDiagonal), 'the wrench is not tilted at 45 degrees');
  });
});
