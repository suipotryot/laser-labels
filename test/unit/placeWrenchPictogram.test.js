import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { placeWrenchPictogram } from '../../src/label/placeWrenchPictogram.js';
import { chooseLayout } from '../../src/label/chooseLayout.js';
import { placeHardwareIcon } from '../../src/label/placeHardwareIcon.js';
import { COLUMNS } from '../../src/label/layout.js';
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

function wrenchExtentOf(outline) {
  return extentOf(contoursOf(outline).flat());
}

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

    const iconExtent = wrenchExtentOf(outline);
    assert.equal(orientation, COLUMNS);
    assert.ok(iconExtent.left > iconZone.x + iconZone.width, 'the wrench is not on the right of the drawing');
    assert.ok(iconExtent.bottom < inkBoxOf(sizeLine).top, 'the wrench is not above its size');
  });

  it('should center the drawing and the wrench column on the label when there are no dimensions', () => {
    const { outline: nutOutline } = placeHardwareIcon(nutSpec, font);

    const { outline: wrenchOutline } = placeWrenchPictogram(nutSpec, font);

    const leftMargin = wrenchExtentOf(nutOutline).left;
    const rightMargin = nutSpec.width - wrenchExtentOf(wrenchOutline).right;
    assert.ok(Math.abs(leftMargin - rightMargin) < 1e-6, `${leftMargin} mm on the left, ${rightMargin} mm on the right`);
  });

  it('should keep the wrench beside its size, in the usage row, on a tall label', () => {
    const tallSpec = { ...nutSpec, width: 20, height: 60 };

    const { outline, sizeLine } = placeWrenchPictogram(tallSpec, font);

    const iconExtent = wrenchExtentOf(outline);
    assert.ok(iconExtent.right < inkBoxOf(sizeLine).left, 'the wrench is not before its size');
  });
});
