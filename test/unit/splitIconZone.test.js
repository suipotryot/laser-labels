import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { splitIconZone, splitIconZoneFor } from '../../src/label/splitIconZone.js';
import { COLUMNS } from '../../src/label/layout.js';
import { FLOATING_POINT_TOLERANCE, isAlmostEqual } from './helpers/geometry.js';

const iconZone = { x: 10, y: 20, width: 40, height: 20 };
const SQUARE = 1;

describe('splitIconZone', () => {
  it('should keep the whole icon zone for the drawing when there is no usage', () => {
    assert.deepEqual(splitIconZone(iconZone, 0, { drawingAspectRatio: SQUARE }), { drawingZone: iconZone, usageBoxes: [], wrenchBox: null });
  });

  it('should give one square box per usage along the bottom of the icon zone', () => {
    const { usageBoxes } = splitIconZone(iconZone, 3, { drawingAspectRatio: SQUARE });

    assert.equal(usageBoxes.length, 3);
    for (const box of usageBoxes) {
      assert.ok(isAlmostEqual(box.width, box.height), 'a box is not square');
      assert.ok(isAlmostEqual(box.y + box.height, iconZone.y + iconZone.height), 'a box is not at the bottom of the zone');
    }
  });

  it('should keep the drawing above the usages, spanning the width of the icon zone', () => {
    const { drawingZone, usageBoxes } = splitIconZone(iconZone, 2, { drawingAspectRatio: SQUARE });

    assert.equal(drawingZone.x, iconZone.x);
    assert.equal(drawingZone.width, iconZone.width);
    assert.equal(drawingZone.y, iconZone.y);
    assert.ok(drawingZone.y + drawingZone.height < usageBoxes[0].y, 'the drawing touches the usages');
  });

  it('should center the usages in the icon zone, side by side with equal gaps', () => {
    const { usageBoxes } = splitIconZone(iconZone, 3, { drawingAspectRatio: SQUARE });

    const [first, second, third] = usageBoxes;
    assert.ok(isAlmostEqual(first.x - iconZone.x, iconZone.x + iconZone.width - (third.x + third.width)), 'the usages are not centered');
    assert.ok(isAlmostEqual(second.x - (first.x + first.width), third.x - (second.x + second.width)), 'the gaps are not equal');
    assert.ok(second.x - (first.x + first.width) > 0, 'the usages touch each other');
  });

  it('should grow the usages into the height left under a drawing that is wide and flat', () => {
    const flatDrawingAspectRatio = 4;
    const drawingHeightAtFullWidth = iconZone.width / flatDrawingAspectRatio;
    const heightLeftUnderDrawing = iconZone.height - drawingHeightAtFullWidth;

    const { usageBoxes, drawingZone } = splitIconZone(iconZone, 2, { drawingAspectRatio: flatDrawingAspectRatio });

    assert.ok(usageBoxes[0].height > iconZone.height * 0.3, 'the usages did not grow');
    assert.ok(drawingZone.height >= drawingHeightAtFullWidth - FLOATING_POINT_TOLERANCE, 'the drawing had to shrink');
    const usageRowHeight = iconZone.height - drawingZone.height;
    assert.ok(usageRowHeight <= heightLeftUnderDrawing + FLOATING_POINT_TOLERANCE, 'the usages overflow the zone');
  });

  it('should not let the room left under a drawing grow the usages taller than the drawing', () => {
    const roomyZone = { x: 0, y: 0, width: 40, height: 30 };
    const flatDrawingAspectRatio = 4;

    const { usageBoxes } = splitIconZone(roomyZone, 1, { drawingAspectRatio: flatDrawingAspectRatio });

    assert.ok(usageBoxes[0].height <= roomyZone.width / flatDrawingAspectRatio + FLOATING_POINT_TOLERANCE, `the usage is ${usageBoxes[0].height} mm tall`);
  });

  it('should refuse a drawing aspect ratio that is not a positive number', () => {
    assert.throws(() => splitIconZone(iconZone, 2, { hasWrench: true }), /aspect ratio/);
    assert.throws(() => splitIconZone(iconZone, 2, { drawingAspectRatio: 0 }), /aspect ratio/);
    assert.throws(() => splitIconZone(iconZone, 2, { drawingAspectRatio: Number.NaN }), /aspect ratio/);
  });

  it('should shrink the usages to fit the width of a narrow icon zone', () => {
    const narrowZone = { x: 0, y: 0, width: 6, height: 20 };

    const { usageBoxes } = splitIconZone(narrowZone, 3, { drawingAspectRatio: SQUARE });

    const last = usageBoxes.at(-1);
    assert.ok(usageBoxes[0].x >= narrowZone.x && last.x + last.width <= narrowZone.x + narrowZone.width + FLOATING_POINT_TOLERANCE, 'the usages overflow the zone');
  });

  it('should give no wrench box when there is no wrench', () => {
    assert.equal(splitIconZone(iconZone, 2, { drawingAspectRatio: SQUARE }).wrenchBox, null);
  });

  it('should give the wrench a box as tall as a usage and twice as wide, after the usages and on the same line', () => {
    const { usageBoxes, wrenchBox } = splitIconZone(iconZone, 2, { drawingAspectRatio: SQUARE, hasWrench: true });

    assert.ok(isAlmostEqual(wrenchBox.height, usageBoxes[0].height), 'the wrench is not as tall as a usage');
    assert.ok(isAlmostEqual(wrenchBox.width, 2 * usageBoxes[0].width), 'the wrench is not twice as wide as a usage');
    assert.ok(isAlmostEqual(wrenchBox.y, usageBoxes[0].y), 'the wrench is not on the line of the usages');
    assert.ok(wrenchBox.x > usageBoxes[1].x + usageBoxes[1].width, 'the wrench does not come after the usages');
  });

  it('should reserve the bottom row for a wrench alone and center it in the icon zone', () => {
    const { drawingZone, usageBoxes, wrenchBox } = splitIconZone(iconZone, 0, { drawingAspectRatio: SQUARE, hasWrench: true });

    assert.deepEqual(usageBoxes, []);
    assert.ok(drawingZone.y + drawingZone.height < wrenchBox.y, 'the drawing touches the wrench');
    assert.ok(isAlmostEqual(wrenchBox.x - iconZone.x, iconZone.x + iconZone.width - (wrenchBox.x + wrenchBox.width)), 'the wrench is not centered');
  });

  it('should center the usages and the wrench together, with equal gaps', () => {
    const { usageBoxes, wrenchBox } = splitIconZone(iconZone, 2, { drawingAspectRatio: SQUARE, hasWrench: true });

    const [first, second] = usageBoxes;
    assert.ok(isAlmostEqual(first.x - iconZone.x, iconZone.x + iconZone.width - (wrenchBox.x + wrenchBox.width)), 'the row is not centered');
    assert.ok(isAlmostEqual(second.x - (first.x + first.width), wrenchBox.x - (second.x + second.width)), 'the gaps are not equal');
  });

  it('should shrink the usages and the wrench to fit the width of a narrow icon zone', () => {
    const narrowZone = { x: 0, y: 0, width: 6, height: 20 };

    const { usageBoxes, wrenchBox } = splitIconZone(narrowZone, 2, { drawingAspectRatio: SQUARE, hasWrench: true });

    assert.ok(usageBoxes[0].x >= narrowZone.x && wrenchBox.x + wrenchBox.width <= narrowZone.x + narrowZone.width + FLOATING_POINT_TOLERANCE, 'the row overflows the zone');
  });
});

describe('splitIconZoneFor', () => {
  const nutSpec = { hardwareType: 'nut', usages: ['metal'], wrenchSize: '13' };

  it('should keep the wrench in the usage row of a layout without columns', () => {
    const { wrenchBox, usageBoxes } = splitIconZoneFor(nutSpec, { orientation: 'sideBySide', iconZone });

    const [usageBox] = usageBoxes;
    assert.ok(wrenchBox.x > usageBox.x + usageBox.width, 'the wrench does not come after the usage');
    assert.equal(wrenchBox.y, usageBox.y);
  });

  describe('with a usage zone beside the drawing', () => {
    const usageZone = { x: 2, y: 20, width: 9, height: 20 };
    const layout = { orientation: COLUMNS, usageZone, iconZone };
    const threeUsagesSpec = { hardwareType: 'screw', usages: ['metal', 'outdoor', 'masonry'] };

    it('should keep the whole icon zone for the drawing', () => {
      assert.deepEqual(splitIconZoneFor(threeUsagesSpec, layout).drawingZone, iconZone);
    });

    it('should fill the usage zone width with square boxes side by side', () => {
      const { usageBoxes } = splitIconZoneFor(threeUsagesSpec, layout);

      const [first, , third] = usageBoxes;
      assert.equal(usageBoxes.length, 3);
      assert.ok(isAlmostEqual(first.x, usageZone.x), 'the row does not start at the left of the zone');
      assert.ok(isAlmostEqual(third.x + third.width, usageZone.x + usageZone.width), 'the row does not end at the right of the zone');
      for (const box of usageBoxes) {
        assert.ok(isAlmostEqual(box.width, box.height), 'a box is not square');
        assert.ok(isAlmostEqual(box.y, first.y), 'the boxes are not on the same line');
      }
    });

    it('should center the usages vertically in the usage zone', () => {
      const [box] = splitIconZoneFor(threeUsagesSpec, layout).usageBoxes;

      assert.ok(isAlmostEqual(box.y - usageZone.y, usageZone.y + usageZone.height - (box.y + box.height)));
    });
  });

  it('should leave the wrench out of the usage row of a layout with columns', () => {
    const { wrenchBox, usageBoxes } = splitIconZoneFor(nutSpec, { orientation: COLUMNS, iconZone });

    assert.equal(wrenchBox, null);
    assert.equal(usageBoxes.length, 1);
  });
});
