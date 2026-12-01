import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { placeHardwareIcon } from '../../src/label/placeHardwareIcon.js';
import { loadTestFont } from './helpers/loadTestFont.js';
import { computeLayout } from '../../src/label/layout.js';
import { outlineExtentOf } from './helpers/geometry.js';

const font = loadTestFont();

const aloneNailSpec = {
  width: 45,
  height: 10,
  hardwareType: 'nail',
  drive: null,
  dimensions: '',
  hasFrame: false,
  usages: [],
};

describe('placeHardwareIcon', () => {
  it('should center a drawing that stands alone on the label', () => {
    const { outline } = placeHardwareIcon(aloneNailSpec, font);

    const { left, right } = outlineExtentOf(outline);
    assert.ok(Math.abs(left - (aloneNailSpec.width - right)) < 1e-6, `${left} mm on the left, ${aloneNailSpec.width - right} mm on the right`);
  });

  it('should draw a drawing that stands alone as big as the label allows', () => {
    const { outline } = placeHardwareIcon(aloneNailSpec, font);

    const { top, bottom } = outlineExtentOf(outline);
    const { iconZone: { height: innerHeight } } = computeLayout(aloneNailSpec, 'sideBySide', 1);
    assert.ok(Math.abs((bottom - top) - innerHeight) < 1e-6, `the drawing is ${bottom - top} mm tall`);
  });
});
