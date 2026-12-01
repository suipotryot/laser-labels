import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { driveColumnWidthFor, fitDriveColumn } from '../../src/text/fitDriveColumn.js';
import { loadTestFont } from './helpers/loadTestFont.js';
import { FLOATING_POINT_TOLERANCE } from './helpers/geometry.js';

const font = loadTestFont();
const zone = { x: 30, y: 1, width: 6, height: 8 };
const driveLine = { text: 'T8H', leadingIcon: 'torx' };

function inkBoxOf({ text, x, baseline, fontSize }) {
  const { x1, y1, x2, y2 } = font.getPath(text, x, baseline, fontSize).getBoundingBox();
  return { left: x1, top: y1, right: x2, bottom: y2 };
}

describe('fitDriveColumn', () => {
  it('should place the drive icon above the drive text, both inside the zone', () => {
    const placed = fitDriveColumn(font, driveLine, zone);

    const { x, y, radius } = placed.leadingIconCircle;
    const textBox = inkBoxOf(placed);
    assert.ok(y + radius < textBox.top, 'the icon touches the text');
    assert.ok(y - radius >= zone.y - FLOATING_POINT_TOLERANCE, 'the icon is above the zone');
    assert.ok(textBox.bottom <= zone.y + zone.height + FLOATING_POINT_TOLERANCE, 'the text is below the zone');
    assert.ok(x - radius >= zone.x - FLOATING_POINT_TOLERANCE && x + radius <= zone.x + zone.width + FLOATING_POINT_TOLERANCE, 'the icon leaves the zone');
  });

  it('should center the icon and the text on the middle of the zone', () => {
    const placed = fitDriveColumn(font, driveLine, zone);

    const textBox = inkBoxOf(placed);
    const middle = zone.x + zone.width / 2;
    assert.ok(Math.abs(placed.leadingIconCircle.x - middle) < FLOATING_POINT_TOLERANCE, 'the icon is not centered');
    assert.ok(Math.abs((textBox.left + textBox.right) / 2 - middle) < FLOATING_POINT_TOLERANCE, 'the text is not centered');
  });

  it('should keep the text and the kind of drive icon of the line', () => {
    const placed = fitDriveColumn(font, driveLine, zone);

    assert.equal(placed.text, 'T8H');
    assert.equal(placed.leadingIcon, 'torx');
  });

  it('should shrink the column to the width of a narrow zone', () => {
    const narrowZone = { ...zone, width: 2 };

    const placed = fitDriveColumn(font, driveLine, narrowZone);

    assert.ok(placed.leadingIconCircle.radius * 2 <= narrowZone.width + FLOATING_POINT_TOLERANCE, 'the icon is wider than the zone');
    const textBox = inkBoxOf(placed);
    assert.ok(textBox.right - textBox.left <= narrowZone.width + FLOATING_POINT_TOLERANCE, 'the text is wider than the zone');
  });
});

describe('driveColumnWidthFor', () => {
  it('should be the narrowest width that fits a column of that height', () => {
    const height = 8;
    const width = driveColumnWidthFor(font, driveLine, height);

    const exactlyFitting = fitDriveColumn(font, driveLine, { x: 0, y: 0, width, height });
    const muchWider = fitDriveColumn(font, driveLine, { x: 0, y: 0, width: width * 3, height });
    assert.ok(Math.abs(exactlyFitting.fontSize - muchWider.fontSize) < FLOATING_POINT_TOLERANCE, 'a wider zone would give a bigger column');
    const narrower = fitDriveColumn(font, driveLine, { x: 0, y: 0, width: width * 0.9, height });
    assert.ok(narrower.fontSize < exactlyFitting.fontSize, 'a narrower zone would still fit the column');
  });
});
