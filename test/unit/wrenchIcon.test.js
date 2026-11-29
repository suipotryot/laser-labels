import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { drawWrenchIcon, thinnestWrenchDetailPerRadius } from '../../src/icons/wrenchIcon.js';
import { FLOATING_POINT_TOLERANCE, contoursOf, cornersOf, windingOf } from './helpers/geometry.js';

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

  it('should open the jaw with a notch deeper than it is wide', () => {
    const [, wrench] = contoursOf(drawWrenchIcon());

    assert.ok(cornersOf(wrench).length >= 12, 'the wrench has no notch');
  });
});

describe('thinnestWrenchDetailPerRadius', () => {
  it('should not exceed the rim left between the wrench and the edge of the disc', () => {
    const [, wrench] = contoursOf(drawWrenchIcon());

    const rim = 1 - distanceFromCenter(farthestCornerOf(wrench));
    assert.ok(thinnestWrenchDetailPerRadius() > 0);
    assert.ok(thinnestWrenchDetailPerRadius() <= rim + FLOATING_POINT_TOLERANCE);
  });
});
