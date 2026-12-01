import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { placeLabelTextLines } from '../../src/label/placeLabelTextLines.js';
import { loadTestFont } from './helpers/loadTestFont.js';
import { chooseLayout } from '../../src/label/chooseLayout.js';
import { COLUMNS } from '../../src/label/layout.js';
import { placeHardwareIcon } from '../../src/label/placeHardwareIcon.js';
import { contoursOf, extentOf } from './helpers/geometry.js';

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

describe('placeLabelTextLines', () => {
  it('should write the dimensions one and a half times bigger than the drive size', () => {
    const [dimensionsLine, driveLine] = placeLabelTextLines({ ...screwSpec, width: 20, height: 60 }, font);

    assert.ok(Math.abs(dimensionsLine.fontSize - 1.5 * driveLine.fontSize) < 1e-9);
  });

  it('should put the drive on the right of the dimensions, its icon above its text, when the layout has a drive column', () => {
    const wideLowSpec = { ...screwSpec, width: 45, height: 10, dimensions: '6x40', drive: { type: 'torx', size: 'T8H' } };

    const [dimensionsLine, driveLine] = placeLabelTextLines(wideLowSpec, font);

    const { x2: dimensionsRight } = font.getPath(dimensionsLine.text, dimensionsLine.x, dimensionsLine.baseline, dimensionsLine.fontSize).getBoundingBox();
    const { x, y, radius } = driveLine.leadingIconCircle;
    assert.equal(chooseLayout(wideLowSpec, font).orientation, COLUMNS);
    assert.ok(x - radius > dimensionsRight, 'the drive icon is not on the right of the dimensions');
    assert.ok(y < driveLine.baseline - driveLine.fontSize * 0.7, 'the drive icon is not above the drive text');
    assert.ok(dimensionsLine.fontSize > 2 * driveLine.fontSize, 'the dimensions are not much bigger than the drive text');
  });

  it('should center the drawing and the dimensions on the label when the dimensions leave room on the right', () => {
    const boltSpec = { ...screwSpec, width: 45, height: 10, hardwareType: 'bolt', dimensions: '3,5x20', drive: null };

    const [dimensionsLine] = placeLabelTextLines(boltSpec, font);

    const { outline } = placeHardwareIcon(boltSpec, font);
    const { left: drawingLeft } = extentOf(contoursOf(outline).flat());
    const { x2: dimensionsRight } = font.getPath(dimensionsLine.text, dimensionsLine.x, dimensionsLine.baseline, dimensionsLine.fontSize).getBoundingBox();
    const rightMargin = boltSpec.width - dimensionsRight;
    assert.ok(Math.abs(drawingLeft - rightMargin) < 1e-6, `${drawingLeft} mm on the left, ${rightMargin} mm on the right`);
  });

  it('should center the text of a label whose text stands above the drawing', () => {
    const tallSpec = { ...screwSpec, width: 20, height: 60 };
    const { orientation, textZone } = chooseLayout(tallSpec, font);
    const [, driveLine] = placeLabelTextLines(tallSpec, font);

    const driveLineLeft = driveLine.leadingIconCircle.x - driveLine.leadingIconCircle.radius;
    const { x2: driveLineRight } = font.getPath(driveLine.text, driveLine.x, driveLine.baseline, driveLine.fontSize).getBoundingBox();
    assert.equal(orientation, 'stacked');
    assert.ok(driveLineLeft > textZone.x + 1, 'the drive line is not narrower than the zone');
    assert.ok(Math.abs((driveLineLeft + driveLineRight) / 2 - (textZone.x + textZone.width / 2)) < 1e-9, 'the drive line is not centered');
  });
});
