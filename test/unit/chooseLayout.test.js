import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { chooseLayout } from '../../src/label/chooseLayout.js';
import { COLUMNS, computeLayout } from '../../src/label/layout.js';
import { loadTestFont } from './helpers/loadTestFont.js';
import { isAlmostEqual } from './helpers/geometry.js';

const font = loadTestFont();

const screwSpec = {
  width: 60,
  height: 20,
  hardwareType: 'screw',
  drive: { type: 'pozidriv', size: 'PZ2' },
  dimensions: '3,5x50',
  hasFrame: false,
  usages: [],
};

describe('chooseLayout', () => {
  it('should put the drive in a column beside big dimensions on a wide and low label', () => {
    const wideLowSpec = { ...screwSpec, width: 45, height: 10, dimensions: '6x40', drive: { type: 'torx', size: 'T8H' } };

    assert.equal(chooseLayout(wideLowSpec, font).orientation, COLUMNS);
  });

  it('should keep the drive beside the drawing, as big as it can be, when there are no dimensions to enlarge', () => {
    const driveOnlySpec = { ...screwSpec, width: 45, height: 10, dimensions: '', drive: { type: 'torx', size: 'T8H' } };

    assert.equal(chooseLayout(driveOnlySpec, font).orientation, 'sideBySide');
  });

  it('should put the wrench in a column on a wide label, even without dimensions or drive', () => {
    const nutSpec = { ...screwSpec, width: 45, height: 10, hardwareType: 'nut', dimensions: '', drive: null, wrenchSize: '13' };

    assert.equal(chooseLayout(nutSpec, font).orientation, COLUMNS);
  });

  it('should not put the wrench in a column when its size would be too small to read there', () => {
    const smallBoltSpec = { ...screwSpec, width: 20, height: 8, hardwareType: 'bolt', dimensions: '', drive: null, wrenchSize: '13' };

    assert.notEqual(chooseLayout(smallBoltSpec, font).orientation, COLUMNS);
  });

  it('should not put the drive in a column on a label too narrow to hold it', () => {
    const narrowSpec = { ...screwSpec, width: 3, height: 8, dimensions: '6x40', drive: { type: 'torx', size: 'T8H' }, usages: ['metal', 'outdoor'] };

    assert.notEqual(chooseLayout(narrowSpec, font).orientation, COLUMNS);
  });

  it('should leave the same room on both sides of a drawing and its dimensions on a wide label', () => {
    const boltSpec = { ...screwSpec, width: 45, height: 10, hardwareType: 'bolt', dimensions: '3,5x20', drive: null };

    const { iconZone, textZone } = chooseLayout(boltSpec, font);

    const roomOnTheLeft = iconZone.x;
    const roomOnTheRight = boltSpec.width - (textZone.x + textZone.width);
    assert.ok(Math.abs(roomOnTheLeft - roomOnTheRight) < 1e-9, `${roomOnTheLeft} mm on the left, ${roomOnTheRight} mm on the right`);
  });

  it('should give the whole inner label to a drawing with nothing beside it', () => {
    const aloneNailSpec = { ...screwSpec, width: 45, height: 10, hardwareType: 'nail', dimensions: '', drive: null };

    const { iconZone } = chooseLayout(aloneNailSpec, font);

    const { iconZone: { x: margin, y, height } } = computeLayout(aloneNailSpec, 'sideBySide', 1);
    assert.deepEqual(iconZone, { x: margin, y, width: aloneNailSpec.width - 2 * margin, height });
  });

  it('should not move the zones of a label with the text above the drawing', () => {
    const { iconZone, textZone } = chooseLayout({ ...screwSpec, width: 20, height: 60 }, font);

    assert.equal(iconZone.x, textZone.x);
    assert.equal(iconZone.width, textZone.width);
  });

  it('should put the text beside the drawing on a wide label with no drive', () => {
    assert.equal(chooseLayout({ ...screwSpec, drive: null }, font).orientation, 'sideBySide');
  });

  it('should put the text above a screw on a tall label', () => {
    assert.equal(chooseLayout({ ...screwSpec, width: 20, height: 60 }, font).orientation, 'stacked');
  });

  it('should favour the text over the drawing, keeping a screw beside a short text on a short label', () => {
    assert.equal(chooseLayout({ ...screwSpec, width: 30, height: 20, dimensions: '4x30' }, font).orientation, 'sideBySide');
  });

  it('should leave room for the usages when choosing between text above the drawing and text beside it', () => {
    const shortLabelSpec = { ...screwSpec, width: 30, height: 15, drive: null, dimensions: 'M8x40' };

    assert.equal(chooseLayout(shortLabelSpec, font).orientation, 'stacked');
    assert.equal(chooseLayout({ ...shortLabelSpec, usages: ['metal', 'outdoor', 'masonry'] }, font).orientation, 'sideBySide');
  });

  it('should put long dimensions above the screw, even on a wide label', () => {
    assert.equal(chooseLayout({ ...screwSpec, drive: null, dimensions: 'M5 x 52 tête fraisée inox A2' }, font).orientation, 'stacked');
  });

  describe('with usages', () => {
    const longSpec = { ...screwSpec, width: 100, height: 10, dimensions: '6x40', drive: { type: 'torx', size: 'T8H' }, usages: ['metal', 'outdoor'] };

    it('should put the usages beside the drawing on a label long enough for them', () => {
      const { orientation, usageZone, iconZone } = chooseLayout(longSpec, font);

      assert.equal(orientation, COLUMNS);
      assert.ok(usageZone.x + usageZone.width < iconZone.x, 'the usages are not left of the drawing');
    });

    it('should put the usages beside the drawing on a long label even without a drive or a wrench', () => {
      const noDriveSpec = { ...longSpec, drive: null, dimensions: '3.5x10' };

      assert.ok(chooseLayout(noDriveSpec, font).usageZone, 'the usages are not beside the drawing');
    });

    it('should keep the usages under the drawing without a drive or a wrench on a label too short for them to be beside it', () => {
      const shortNoDriveSpec = { ...longSpec, width: 40, drive: null, dimensions: '3.5x10' };

      assert.equal(chooseLayout(shortNoDriveSpec, font).usageZone, undefined);
    });

    it('should keep the usages under the drawing on a label too short for them to be beside it', () => {
      const { orientation, usageZone } = chooseLayout({ ...longSpec, width: 45 }, font);

      assert.equal(orientation, COLUMNS);
      assert.equal(usageZone, undefined);
    });

    it('should keep the usages under the drawing when they would not be bigger beside it', () => {
      const threeUsagesSpec = { ...longSpec, width: 62, usages: ['metal', 'outdoor', 'masonry'] };

      assert.equal(chooseLayout(threeUsagesSpec, font).usageZone, undefined);
    });

    it('should leave the same room on both sides of the usages, the drawing, the dimensions and the drive', () => {
      const { usageZone, columnZone } = chooseLayout(longSpec, font);

      const roomOnTheLeft = usageZone.x;
      const roomOnTheRight = longSpec.width - (columnZone.x + columnZone.width);
      assert.ok(isAlmostEqual(roomOnTheLeft, roomOnTheRight), `${roomOnTheLeft} mm on the left, ${roomOnTheRight} mm on the right`);
    });
  });
});
