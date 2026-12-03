import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeColumnsLayout, computeLayout } from '../../src/label/layout.js';
import { usageRowWidthInSides } from '../../src/label/splitIconZone.js';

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
  const wantedWidths = { dimensionsWidth: 14, columnWidth: 5 };
  const measureWidths = () => wantedWidths;

  it('should place the icon zone, the text zone and the column from left to right, as tall as each other', () => {
    const { iconZone, textZone, columnZone } = computeColumnsLayout(size, LYING_SCREW_ASPECT_RATIO, measureWidths);

    assert.ok(iconZone.x + iconZone.width < textZone.x);
    assert.ok(textZone.x + textZone.width < columnZone.x);
    assert.equal(iconZone.height, textZone.height);
    assert.equal(textZone.height, columnZone.height);
    assert.equal(iconZone.y, columnZone.y);
  });

  it('should give the text the width it wants and the icon zone the rest when there is room', () => {
    const { iconZone: usualIconZone } = computeLayout(size, 'sideBySide', LYING_SCREW_ASPECT_RATIO);

    const { iconZone, textZone } = computeColumnsLayout(size, LYING_SCREW_ASPECT_RATIO, measureWidths);

    assert.ok(isAlmostEqual(textZone.width, wantedWidths.dimensionsWidth));
    assert.ok(iconZone.width > usualIconZone.width, 'the icon zone did not take the room left');
  });

  it('should keep the icon zone at its usual share of a narrow label, shrinking the text instead', () => {
    const { iconZone: usualIconZone } = computeLayout(size, 'sideBySide', LYING_SCREW_ASPECT_RATIO);

    const { iconZone, textZone } = computeColumnsLayout(size, LYING_SCREW_ASPECT_RATIO, () => ({ dimensionsWidth: 40, columnWidth: 5 }));

    assert.ok(isAlmostEqual(iconZone.width, usualIconZone.width));
    assert.ok(textZone.width < 40);
  });

  it('should never give the drawing more width than it can use at the height of the label', () => {
    const { iconZone, textZone } = computeColumnsLayout(size, LYING_SCREW_ASPECT_RATIO, () => ({ dimensionsWidth: 1, columnWidth: 5 }));

    assert.ok(isAlmostEqual(iconZone.width, iconZone.height * LYING_SCREW_ASPECT_RATIO));
    assert.ok(textZone.width > 1, 'the room left by the drawing went nowhere');
  });

  it('should bring the columns right after the drawing when there are no dimensions', () => {
    const { iconZone, textZone, columnZone } = computeColumnsLayout(size, LYING_SCREW_ASPECT_RATIO, () => ({ dimensionsWidth: 0, columnWidth: 5 }));

    assert.equal(textZone.width, 0);
    assert.ok(isAlmostEqual(columnZone.x, textZone.x));
    assert.ok(columnZone.x > iconZone.x + iconZone.width);
  });

  describe('with a row of usages', () => {
    const longSize = { width: 90, height: 10 };
    const TWO_USAGES_ROW_WIDTH_IN_SIDES = usageRowWidthInSides(2);

    it('should place the usage zone left of the drawing, as tall as the label inside', () => {
      const { usageZone, iconZone } = computeColumnsLayout(longSize, LYING_SCREW_ASPECT_RATIO, measureWidths, TWO_USAGES_ROW_WIDTH_IN_SIDES);

      assert.ok(usageZone.x + usageZone.width < iconZone.x);
      assert.equal(usageZone.y, iconZone.y);
      assert.equal(usageZone.height, iconZone.height);
    });

    it('should give the usages no more than the height of the label inside as a side', () => {
      const { usageZone } = computeColumnsLayout({ width: 200, height: 10 }, LYING_SCREW_ASPECT_RATIO, measureWidths, TWO_USAGES_ROW_WIDTH_IN_SIDES);

      assert.ok(isAlmostEqual(usageZone.width, TWO_USAGES_ROW_WIDTH_IN_SIDES * usageZone.height));
    });

    it('should leave the drawing at its full size and the text at the width it wants', () => {
      const { iconZone, textZone } = computeColumnsLayout(longSize, LYING_SCREW_ASPECT_RATIO, measureWidths, TWO_USAGES_ROW_WIDTH_IN_SIDES);

      assert.ok(isAlmostEqual(iconZone.width, iconZone.height * LYING_SCREW_ASPECT_RATIO));
      assert.ok(textZone.width >= wantedWidths.dimensionsWidth - 1e-9);
    });

    it('should shrink the usages to the room left once the drawing and the text have their size', () => {
      const { usageZone: roomyZone } = computeColumnsLayout(longSize, LYING_SCREW_ASPECT_RATIO, measureWidths, TWO_USAGES_ROW_WIDTH_IN_SIDES);
      const { usageZone: tightZone } = computeColumnsLayout({ width: 70, height: 10 }, LYING_SCREW_ASPECT_RATIO, measureWidths, TWO_USAGES_ROW_WIDTH_IN_SIDES);

      assert.ok(tightZone.width < roomyZone.width);
    });

    it('should give no usage zone when the drawing and the text would have to shrink to make room', () => {
      const layout = computeColumnsLayout(size, LYING_SCREW_ASPECT_RATIO, measureWidths, TWO_USAGES_ROW_WIDTH_IN_SIDES);

      assert.equal(layout.usageZone, undefined);
    });

    it('should leave no gap after the text when there is no column', () => {
      const { textZone, columnZone } = computeColumnsLayout(longSize, LYING_SCREW_ASPECT_RATIO, () => ({ dimensionsWidth: 14, columnWidth: 0 }), TWO_USAGES_ROW_WIDTH_IN_SIDES);

      assert.equal(columnZone.width, 0);
      assert.ok(isAlmostEqual(columnZone.x, textZone.x + textZone.width));
    });

    it('should give no usage zone when there are no usages', () => {
      assert.equal(computeColumnsLayout(longSize, LYING_SCREW_ASPECT_RATIO, measureWidths).usageZone, undefined);
    });
  });
});
