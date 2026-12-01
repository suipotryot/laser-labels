import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeColumnsLayout, computeLayout } from '../../src/label/layout.js';

const LYING_SCREW_ASPECT_RATIO = 4;

function isAlmostEqual(actual, expected) {
  return Math.abs(actual - expected) < 1e-9;
}

describe('computeLayout', () => {
  it('should place the icon zone left of the text zone in a side-by-side layout', () => {
    const { iconZone, textZone } = computeLayout({ width: 60, height: 20 }, 'sideBySide', LYING_SCREW_ASPECT_RATIO);

    assert.ok(iconZone.x + iconZone.width < textZone.x);
    assert.equal(iconZone.y, textZone.y);
    assert.equal(iconZone.height, textZone.height);
  });

  it('should place the text zone above the icon zone in a stacked layout', () => {
    const { iconZone, textZone } = computeLayout({ width: 20, height: 60 }, 'stacked', LYING_SCREW_ASPECT_RATIO);

    assert.ok(textZone.y + textZone.height < iconZone.y);
    assert.equal(iconZone.x, textZone.x);
    assert.equal(iconZone.width, textZone.width);
  });

  it('should give a lying drawing the whole width of a stacked layout and only the height it needs', () => {
    const { iconZone } = computeLayout({ width: 20, height: 60 }, 'stacked', LYING_SCREW_ASPECT_RATIO);

    assert.ok(isAlmostEqual(iconZone.height, iconZone.width / LYING_SCREW_ASPECT_RATIO));
  });

  it('should give a drawing only the width it needs in a side-by-side layout', () => {
    const squareNutAspectRatio = 1;
    const { iconZone } = computeLayout({ width: 60, height: 20 }, 'sideBySide', squareNutAspectRatio);

    assert.ok(isAlmostEqual(iconZone.width, iconZone.height));
  });

  it('should never give the drawing more than a share of the label', () => {
    const { iconZone, textZone } = computeLayout({ width: 200, height: 20 }, 'sideBySide', 50);

    assert.ok(textZone.width > iconZone.width);
  });
});

describe('computeColumnsLayout', () => {
  const size = { width: 45, height: 10 };
  const wantedWidths = { dimensionsWidth: 14, columnWidths: [5] };
  const measureWidths = () => wantedWidths;

  it('should place the icon zone, the text zone and the column from left to right, as tall as each other', () => {
    const { iconZone, textZone, columnZones } = computeColumnsLayout(size, LYING_SCREW_ASPECT_RATIO, measureWidths);

    assert.ok(iconZone.x + iconZone.width < textZone.x);
    assert.ok(textZone.x + textZone.width < columnZones[0].x);
    assert.equal(iconZone.height, textZone.height);
    assert.equal(textZone.height, columnZones[0].height);
    assert.equal(iconZone.y, columnZones[0].y);
  });

  it('should place several columns from left to right, each as wide as it wants', () => {
    const { columnZones } = computeColumnsLayout(size, LYING_SCREW_ASPECT_RATIO, () => ({ dimensionsWidth: 14, columnWidths: [5, 4] }));

    assert.ok(columnZones[0].x + columnZones[0].width < columnZones[1].x);
    assert.ok(isAlmostEqual(columnZones[0].width, 5));
    assert.ok(isAlmostEqual(columnZones[1].width, 4));
  });

  it('should give the text the width it wants and the icon zone the rest when there is room', () => {
    const { iconZone: usualIconZone } = computeLayout(size, 'sideBySide', LYING_SCREW_ASPECT_RATIO);

    const { iconZone, textZone } = computeColumnsLayout(size, LYING_SCREW_ASPECT_RATIO, measureWidths);

    assert.ok(isAlmostEqual(textZone.width, wantedWidths.dimensionsWidth));
    assert.ok(iconZone.width > usualIconZone.width, 'the icon zone did not take the room left');
  });

  it('should keep the icon zone at its usual share of a narrow label, shrinking the text instead', () => {
    const { iconZone: usualIconZone } = computeLayout(size, 'sideBySide', LYING_SCREW_ASPECT_RATIO);

    const { iconZone, textZone } = computeColumnsLayout(size, LYING_SCREW_ASPECT_RATIO, () => ({ dimensionsWidth: 40, columnWidths: [5] }));

    assert.ok(isAlmostEqual(iconZone.width, usualIconZone.width));
    assert.ok(textZone.width < 40);
  });

  it('should never give the drawing more width than it can use at the height of the label', () => {
    const { iconZone, textZone } = computeColumnsLayout(size, LYING_SCREW_ASPECT_RATIO, () => ({ dimensionsWidth: 1, columnWidths: [5] }));

    assert.ok(isAlmostEqual(iconZone.width, iconZone.height * LYING_SCREW_ASPECT_RATIO));
    assert.ok(textZone.width > 1, 'the room left by the drawing went nowhere');
  });

  it('should bring the columns right after the drawing when there are no dimensions', () => {
    const { iconZone, textZone, columnZones } = computeColumnsLayout(size, LYING_SCREW_ASPECT_RATIO, () => ({ dimensionsWidth: 0, columnWidths: [5] }));

    assert.equal(textZone.width, 0);
    assert.ok(isAlmostEqual(columnZones[0].x, textZone.x));
    assert.ok(columnZones[0].x > iconZone.x + iconZone.width);
  });
});
