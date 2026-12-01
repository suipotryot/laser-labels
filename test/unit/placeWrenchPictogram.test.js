import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { placeWrenchPictogram } from '../../src/label/placeWrenchPictogram.js';
import { placeLabelTextLines } from '../../src/label/placeLabelTextLines.js';
import { chooseLayout } from '../../src/label/chooseLayout.js';
import { loadTestFont } from './helpers/loadTestFont.js';
import { extentOf, contoursOf } from './helpers/geometry.js';

const font = loadTestFont();

const nutSpec = {
  width: 45,
  height: 10,
  hardwareType: 'nut',
  drive: null,
  dimensions: '',
  hasFrame: false,
  usages: [],
  wrenchSize: '13',
};

function inkBoxOf({ text, x, baseline, fontSize }) {
  const { x1, y1, x2, y2 } = font.getPath(text, x, baseline, fontSize).getBoundingBox();
  return { left: x1, top: y1, right: x2, bottom: y2 };
}

describe('placeWrenchPictogram', () => {
  it('should place no pictogram when the label has no wrench', () => {
    assert.equal(placeWrenchPictogram({ ...nutSpec, wrenchSize: null }, font), null);
  });

  it('should put the wrench icon above its size, in a column on the right of the drawing, when the layout has columns', () => {
    const { iconZone, orientation } = chooseLayout(nutSpec, font);

    const { outline, sizeLine } = placeWrenchPictogram(nutSpec, font);

    const iconExtent = extentOf(contoursOf(outline).flat());
    assert.equal(orientation, 'columns');
    assert.ok(iconExtent.left > iconZone.x + iconZone.width, 'the wrench is not on the right of the drawing');
    assert.ok(iconExtent.bottom < inkBoxOf(sizeLine).top, 'the wrench is not above its size');
  });

  it('should keep the wrench beside its size, in the usage row, on a tall label', () => {
    const tallSpec = { ...nutSpec, width: 20, height: 60 };

    const { outline, sizeLine } = placeWrenchPictogram(tallSpec, font);

    const iconExtent = extentOf(contoursOf(outline).flat());
    assert.ok(iconExtent.right < inkBoxOf(sizeLine).left, 'the wrench is not before its size');
  });

  it('should put the wrench column on the right of the drive column', () => {
    const boltSpec = { ...nutSpec, hardwareType: 'bolt', dimensions: 'M8x40', drive: { type: 'torx', size: 'T40' } };

    const { outline } = placeWrenchPictogram(boltSpec, font);

    const [, driveLine] = placeLabelTextLines(boltSpec, font);
    const wrenchExtent = extentOf(contoursOf(outline).flat());
    assert.ok(wrenchExtent.left > driveLine.leadingIconCircle.x + driveLine.leadingIconCircle.radius, 'the wrench is not on the right of the drive');
  });
});
