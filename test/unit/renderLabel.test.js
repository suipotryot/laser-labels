import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { DOMParser } from '@xmldom/xmldom';
import { renderLabel } from '../../src/label/renderLabel.js';
import { chooseLayout } from '../../src/label/chooseLayout.js';
import { loadTestFont } from './helpers/loadTestFont.js';
import { placeLabelTextLines } from '../../src/label/placeLabelTextLines.js';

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

function throwOnParseError(level, message) {
  if (level !== 'warning') {
    throw new Error(`Invalid SVG: ${message}`);
  }
}

function parseSvg(svgText) {
  const parser = new DOMParser({ onError: throwOnParseError });
  return parser.parseFromString(svgText, 'image/svg+xml').documentElement;
}

function textPathsOf(svg) {
  return Array.from(svg.getElementsByTagName('path')).filter((path) => path.hasAttribute('aria-label'));
}

function textLinesOf(svg) {
  return textPathsOf(svg).map((path) => path.getAttribute('aria-label'));
}

const PATH_COMMAND = /[MLQC][^MLQCZ]*/g;

function onCurvePointsOf(path) {
  return path.getAttribute('d').match(PATH_COMMAND).map((command) => {
    const [x, y] = command.slice(1).trim().split(/\s+/).map(Number).slice(-2);
    return { x, y };
  });
}

function driveIconPathsOf(svg) {
  return Array.from(svg.getElementsByTagName('path')).filter((path) => path.hasAttribute('data-drive-icon'));
}

function pathsWithAttribute(svg, attribute) {
  return Array.from(svg.getElementsByTagName('path')).filter((path) => path.hasAttribute(attribute));
}

function isRedLineOrBlueFill(path) {
  const paint = `${path.getAttribute('fill')} ${path.getAttribute('stroke')}`;
  return paint === 'none #ff0000' || paint === '#0000ff none';
}

function usageGroupsOf(svg) {
  return Array.from(svg.getElementsByTagName('g')).filter((group) => group.hasAttribute('data-usage-icon'));
}

function pathsInside(element) {
  return Array.from(element.getElementsByTagName('path'));
}

function textPathOf(svg, text) {
  return textPathsOf(svg).find((path) => path.getAttribute('aria-label') === text);
}

function horizontalSpanOf(path) {
  const xs = onCurvePointsOf(path).map(({ x }) => x);
  return { left: Math.min(...xs), right: Math.max(...xs) };
}

function verticalSpanOf(path) {
  const ys = onCurvePointsOf(path).map(({ y }) => y);
  return { top: Math.min(...ys), bottom: Math.max(...ys) };
}

function roundToMicrometer(millimeters) {
  return Math.round(millimeters * 1000) / 1000;
}

function isInsideZone(point, zone) {
  return point.x >= zone.x && point.x <= zone.x + zone.width && point.y >= zone.y && point.y <= zone.y + zone.height;
}

describe('renderLabel', () => {
  it('should size the SVG in millimeters', () => {
    const svg = parseSvg(renderLabel(screwSpec, font));

    assert.equal(svg.getAttribute('width'), '60mm');
    assert.equal(svg.getAttribute('height'), '20mm');
    assert.equal(svg.getAttribute('viewBox'), '0 0 60 20');
  });

  it('should leave the colors to each path, so that they survive being embedded without the root element', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, hasFrame: true, wrenchSize: '13', usages: ['metal', 'outdoor', 'masonry'] }, font));

    for (const attribute of ['fill', 'stroke', 'stroke-width']) {
      assert.equal(svg.hasAttribute(attribute), false, `the root element carries ${attribute}`);
    }
    for (const path of pathsInside(svg)) {
      assert.ok(isRedLineOrBlueFill(path), 'a path is neither a red line nor a blue fill');
    }
  });

  it('should engrave the frame as an unfilled red line', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, hasFrame: true }, font));
    const [frame] = pathsWithAttribute(svg, 'data-frame');

    assert.equal(frame.getAttribute('fill'), 'none');
    assert.equal(frame.getAttribute('stroke'), '#ff0000');
    assert.ok(Number(frame.getAttribute('stroke-width')) > 0);
  });

  it('should draw a frame along the label edges when asked', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, hasFrame: true }, font));
    const [frame] = pathsWithAttribute(svg, 'data-frame');
    const halfStroke = Number(frame.getAttribute('stroke-width')) / 2;

    assert.deepEqual(horizontalSpanOf(frame), { left: halfStroke, right: screwSpec.width - halfStroke });
    assert.deepEqual(verticalSpanOf(frame), { top: halfStroke, bottom: screwSpec.height - halfStroke });
  });

  it('should round the corners of the frame by a tenth of the smaller side', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, hasFrame: true }, font));
    const [frame] = pathsWithAttribute(svg, 'data-frame');
    const halfStroke = Number(frame.getAttribute('stroke-width')) / 2;
    const rounding = Math.min(screwSpec.width, screwSpec.height) / 10;

    assert.ok(onCurvePointsOf(frame).some(({ x, y }) => x === roundToMicrometer(halfStroke + rounding) && y === halfStroke));
    assert.ok(onCurvePointsOf(frame).every(({ x, y }) => !(x === halfStroke && y === halfStroke)));
    assert.match(frame.getAttribute('d'), /Q/);
  });

  it('should not draw any frame when not asked', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, hasFrame: false }, font));

    assert.equal(pathsWithAttribute(svg, 'data-frame').length, 0);
  });

  it('should draw the drive icon just before the drive size when the drive stands on its own line', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, width: 20, height: 60 }, font));

    const [driveIcon] = driveIconPathsOf(svg);
    assert.equal(driveIcon.getAttribute('data-drive-icon'), 'pozidriv');
    assert.ok(horizontalSpanOf(driveIcon).right < horizontalSpanOf(textPathOf(svg, 'PZ2')).left);
  });

  it('should keep the drive icon inside the text zone of a narrow stacked label', () => {
    const narrowSpec = { ...screwSpec, width: 15, height: 40, drive: { type: 'torxTamperResistant', size: 'T40H' } };
    const { textZone } = chooseLayout(narrowSpec, font);
    const svg = parseSvg(renderLabel(narrowSpec, font));

    for (const point of driveIconPathsOf(svg).flatMap(onCurvePointsOf)) {
      assert.ok(isInsideZone(point, textZone), `(${point.x}, ${point.y}) is outside the text zone`);
    }
  });

  it('should draw the drive icon at the size of the circle it was given', () => {
    const svg = parseSvg(renderLabel(screwSpec, font));
    const [, driveLine] = placeLabelTextLines(screwSpec, font);

    const { x, y, radius } = driveLine.leadingIconCircle;
    const [driveIcon] = driveIconPathsOf(svg);
    assert.deepEqual(horizontalSpanOf(driveIcon), { left: roundToMicrometer(x - radius), right: roundToMicrometer(x + radius) });
    assert.deepEqual(verticalSpanOf(driveIcon), { top: roundToMicrometer(y - radius), bottom: roundToMicrometer(y + radius) });
  });

  it('should draw the hardware silhouette and its strokes inside the icon zone', () => {
    const { iconZone } = chooseLayout(screwSpec, font);
    const svg = parseSvg(renderLabel(screwSpec, font));

    const [silhouette] = pathsWithAttribute(svg, 'data-hardware-outline');
    const [strokes] = pathsWithAttribute(svg, 'data-hardware-strokes');
    assert.equal(silhouette.getAttribute('data-hardware-outline'), 'screw');
    assert.equal(strokes.getAttribute('data-hardware-strokes'), 'screw');
    for (const point of [silhouette, strokes].flatMap(onCurvePointsOf)) {
      assert.ok(isInsideZone(point, iconZone), `(${point.x}, ${point.y}) is outside the icon zone`);
    }
  });

  it('should engrave the text as a blue fill with even-odd holes and no outline', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, wrenchSize: '13' }, font));

    assert.ok(textPathsOf(svg).length > 1);
    for (const path of textPathsOf(svg)) {
      assert.equal(path.getAttribute('fill'), '#0000ff');
      assert.equal(path.getAttribute('fill-rule'), 'evenodd');
      assert.equal(path.getAttribute('stroke'), 'none');
    }
  });

  it('should engrave the ring around the drive icon as a blue fill', () => {
    const svg = parseSvg(renderLabel(screwSpec, font));
    const [driveIcon] = driveIconPathsOf(svg);

    assert.equal(driveIcon.getAttribute('fill'), '#0000ff');
    assert.equal(driveIcon.getAttribute('fill-rule'), 'evenodd');
    assert.equal(driveIcon.getAttribute('stroke'), 'none');
  });

  it('should engrave the wrench icon as a blue fill', () => {
    const nutSpec = { ...screwSpec, hardwareType: 'nut', drive: null, dimensions: '', wrenchSize: '13' };
    const [wrench] = pathsWithAttribute(parseSvg(renderLabel(nutSpec, font)), 'data-wrench-icon');

    assert.equal(wrench.getAttribute('fill'), '#0000ff');
    assert.equal(wrench.getAttribute('fill-rule'), 'evenodd');
    assert.equal(wrench.getAttribute('stroke'), 'none');
  });

  it('should engrave the hardware silhouette and its strokes as unfilled red lines', () => {
    const svg = parseSvg(renderLabel(screwSpec, font));
    const hardwarePaths = [...pathsWithAttribute(svg, 'data-hardware-outline'), ...pathsWithAttribute(svg, 'data-hardware-strokes')];

    assert.equal(hardwarePaths.length, 2);
    for (const path of hardwarePaths) {
      assert.equal(path.getAttribute('fill'), 'none');
      assert.equal(path.getAttribute('stroke'), '#ff0000');
    }
  });

  it('should lay the silhouette across the whole width of a tall label, below the text', () => {
    const tallSpec = { ...screwSpec, width: 20, height: 60 };
    const { iconZone } = chooseLayout(tallSpec, font);
    const svg = parseSvg(renderLabel(tallSpec, font));

    const [silhouette] = pathsWithAttribute(svg, 'data-hardware-outline');
    const [strokesPath] = pathsWithAttribute(svg, 'data-hardware-strokes');
    const { left, right } = horizontalSpanOf(silhouette);
    const { top, bottom } = verticalSpanOf(silhouette);
    assert.ok(right - left > 3 * (bottom - top), 'the silhouette is not lying');
    assert.ok(Math.abs(right - left - iconZone.width) < 1e-3, 'the silhouette does not take the whole width');
    assert.ok([silhouette, strokesPath].flatMap(onCurvePointsOf).every((point) => isInsideZone(point, iconZone)), 'the silhouette leaves its zone');
    for (const point of textPathsOf(svg).flatMap(onCurvePointsOf)) {
      assert.ok(point.y < iconZone.y, 'the text is not above the silhouette');
    }
  });

  it('should keep the silhouette lying on a label wider than tall, whatever the shape of its icon zone', () => {
    const shortLabelSpec = { ...screwSpec, width: 30, height: 20 };
    const svg = parseSvg(renderLabel(shortLabelSpec, font));

    const [silhouette] = pathsWithAttribute(svg, 'data-hardware-outline');
    const { left, right } = horizontalSpanOf(silhouette);
    const { top, bottom } = verticalSpanOf(silhouette);
    assert.ok(right - left > 3 * (bottom - top), 'the silhouette is not lying');
  });

  it('should draw more threads on a fully threaded screw than on a partially threaded one', () => {
    const threadPointCountOf = (threadLength) => {
      const svg = parseSvg(renderLabel({ ...screwSpec, threadLength }, font));
      return pathsWithAttribute(svg, 'data-hardware-strokes').flatMap(onCurvePointsOf).length;
    };

    assert.ok(threadPointCountOf('full') > threadPointCountOf('partial'));
  });

  it('should draw a narrower nail when it has a lost head', () => {
    const nailSpec = { ...screwSpec, hardwareType: 'nail', drive: null, usages: [] };
    const heightOfNail = (spec) => {
      const [silhouette] = pathsWithAttribute(parseSvg(renderLabel(spec, font)), 'data-hardware-outline');
      const { top, bottom } = verticalSpanOf(silhouette);
      return bottom - top;
    };

    assert.ok(heightOfNail({ ...nailSpec, lostHead: true }) < heightOfNail({ ...nailSpec, lostHead: false }));
  });

  it('should draw a screw with a rounded outline when it has a round head', () => {
    const curveCountOf = (spec) => {
      const [silhouette] = pathsWithAttribute(parseSvg(renderLabel(spec, font)), 'data-hardware-outline');
      return silhouette.getAttribute('d').split('Q').length - 1;
    };

    assert.ok(curveCountOf({ ...screwSpec, roundHead: true }) > curveCountOf({ ...screwSpec, roundHead: false }));
  });

  it('should draw no strokes path for hardware without strokes', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, hardwareType: 'nut', drive: null }, font));

    assert.equal(pathsWithAttribute(svg, 'data-hardware-outline').length, 1);
    assert.equal(pathsWithAttribute(svg, 'data-hardware-strokes').length, 0);
  });

  it('should draw each ticked usage in the order of the catalog', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, usages: ['metal', 'outdoor', 'masonry'] }, font));

    assert.deepEqual(usageGroupsOf(svg).map((group) => group.getAttribute('data-usage-icon')), ['metal', 'outdoor', 'masonry']);
  });

  it('should draw the usages taller than a quarter of the icon zone when the silhouette leaves room under it', () => {
    const wideSpec = { ...screwSpec, width: 45, height: 10, dimensions: '6x40', drive: null, hasFrame: true, usages: ['metal', 'outdoor', 'masonry'] };
    const { iconZone } = chooseLayout(wideSpec, font);
    const svg = parseSvg(renderLabel(wideSpec, font));

    const usageYs = usageGroupsOf(svg).flatMap(pathsInside).flatMap(onCurvePointsOf).map(({ y }) => y);
    const usageHeight = Math.max(...usageYs) - Math.min(...usageYs);
    assert.ok(usageHeight > iconZone.height * 0.25, `the usages are only ${usageHeight} mm tall`);
  });

  it('should keep the usages below the silhouette, inside the icon zone', () => {
    const usagesSpec = { ...screwSpec, usages: ['metal', 'outdoor', 'masonry'] };
    const { iconZone } = chooseLayout(usagesSpec, font);
    const svg = parseSvg(renderLabel(usagesSpec, font));

    const usagePaths = usageGroupsOf(svg).flatMap(pathsInside);
    const [silhouette] = pathsWithAttribute(svg, 'data-hardware-outline');
    for (const point of usagePaths.flatMap(onCurvePointsOf)) {
      assert.ok(isInsideZone(point, iconZone), `(${point.x}, ${point.y}) is outside the icon zone`);
      assert.ok(point.y >= verticalSpanOf(silhouette).bottom, 'a usage is not below the silhouette');
    }
  });

  it('should engrave the ellipses of the metal and the water drop as blue fills, and nothing filled for the masonry', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, usages: ['metal', 'outdoor', 'masonry'] }, font));

    const fillPaths = pathsWithAttribute(svg, 'data-usage-fill');
    assert.deepEqual(fillPaths.map((path) => path.parentNode.getAttribute('data-usage-icon')), ['metal', 'outdoor']);
    for (const path of fillPaths) {
      assert.equal(path.getAttribute('fill'), '#0000ff');
      assert.equal(path.getAttribute('fill-rule'), 'evenodd');
      assert.equal(path.getAttribute('stroke'), 'none');
    }
  });

  it('should engrave the plate of the metal and the wall and joints of the masonry as unfilled red lines, and no lines for the water drop', () => {
    const usagesSpec = { ...screwSpec, usages: ['metal', 'outdoor', 'masonry'] };
    const { iconZone } = chooseLayout(usagesSpec, font);
    const svg = parseSvg(renderLabel(usagesSpec, font));

    const strokePaths = pathsWithAttribute(svg, 'data-usage-strokes');
    assert.deepEqual(strokePaths.map((path) => path.parentNode.getAttribute('data-usage-icon')), ['metal', 'masonry']);
    for (const path of strokePaths) {
      assert.equal(path.getAttribute('fill'), 'none');
      assert.equal(path.getAttribute('stroke'), '#ff0000');
    }
    for (const point of strokePaths.flatMap(onCurvePointsOf)) {
      assert.ok(isInsideZone(point, iconZone), `(${point.x}, ${point.y}) is outside the icon zone`);
    }
  });

  it('should draw the wrench icon and its size side by side in the usage row of a tall label, below the silhouette and inside the icon zone', () => {
    const nutSpec = { ...screwSpec, width: 20, height: 60, hardwareType: 'nut', drive: null, dimensions: '', usages: ['metal'], wrenchSize: '13' };
    const { iconZone } = chooseLayout(nutSpec, font);
    const svg = parseSvg(renderLabel(nutSpec, font));

    const [wrench] = pathsWithAttribute(svg, 'data-wrench-icon');
    const [silhouette] = pathsWithAttribute(svg, 'data-hardware-outline');
    const usagePaths = pathsInside(usageGroupsOf(svg)[0]);
    const size = textPathOf(svg, '13');
    for (const point of [...onCurvePointsOf(wrench), ...onCurvePointsOf(size)]) {
      assert.ok(isInsideZone(point, iconZone), `(${point.x}, ${point.y}) is outside the icon zone`);
      assert.ok(point.y >= verticalSpanOf(silhouette).bottom, 'the wrench is not below the silhouette');
    }
    assert.ok(Math.min(...onCurvePointsOf(wrench).map(({ x }) => x)) > Math.max(...usagePaths.flatMap(onCurvePointsOf).map(({ x }) => x)), 'the wrench does not come after the usage');
    assert.ok(Math.min(...onCurvePointsOf(size).map(({ x }) => x)) > Math.max(...onCurvePointsOf(wrench).map(({ x }) => x)), 'the size is not right of the wrench');
  });

  it('should draw the wrench size right next to the wrench icon in the usage row of a tall label', () => {
    const nutSpec = { ...screwSpec, width: 20, height: 60, hardwareType: 'nut', drive: null, dimensions: '', wrenchSize: '13' };
    const svg = parseSvg(renderLabel(nutSpec, font));

    const [wrench] = pathsWithAttribute(svg, 'data-wrench-icon');
    const wrenchXs = onCurvePointsOf(wrench).map(({ x }) => x);
    const iconDiameter = Math.max(...wrenchXs) - Math.min(...wrenchXs);
    const gap = Math.min(...onCurvePointsOf(textPathOf(svg, '13')).map(({ x }) => x)) - Math.max(...wrenchXs);
    assert.ok(gap > 0 && gap <= 0.08 * iconDiameter, `the size is ${gap / iconDiameter} icon diameters from the wrench`);
  });

  it('should render the wrench icon as valid XML', () => {
    const svgText = renderLabel({ ...screwSpec, hardwareType: 'nut', drive: null, wrenchSize: '13' }, font);

    assert.match(svgText, /data-wrench-icon="wrench"/);
  });

  it('should draw no wrench icon and no size when there is no wrench', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, hardwareType: 'nut', drive: null, wrenchSize: null }, font));

    assert.equal(pathsWithAttribute(svg, 'data-wrench-icon').length, 0);
    assert.deepEqual(textLinesOf(svg), ['3,5x50']);
  });

  it('should draw no usage icon when no usage is ticked', () => {
    const svg = parseSvg(renderLabel(screwSpec, font));

    assert.equal(usageGroupsOf(svg).length, 0);
  });

  it('should draw no drive icon when there is no drive', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, drive: null }, font));

    assert.equal(driveIconPathsOf(svg).length, 0);
  });

  it('should write the dimensions and the drive size as text lines, leaving the hardware type to the icon', () => {
    const svg = parseSvg(renderLabel(screwSpec, font));

    assert.deepEqual(textLinesOf(svg), ['3,5x50', 'PZ2']);
  });

  it('should leave out the drive line when there is no drive', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, hardwareType: 'nut', drive: null, dimensions: 'M6' }, font));

    assert.deepEqual(textLinesOf(svg), ['M6']);
  });

  it('should leave out the dimensions line when no dimensions are given', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, dimensions: '' }, font));

    assert.deepEqual(textLinesOf(svg), ['PZ2']);
  });

  it('should write no text at all when there are neither dimensions nor drive', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, hardwareType: 'nut', drive: null, dimensions: '' }, font));

    assert.deepEqual(textLinesOf(svg), []);
  });

  it('should escape XML special characters typed in the dimensions', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, dimensions: '<5 & >3' }, font));

    assert.deepEqual(textLinesOf(svg), ['<5 & >3', 'PZ2']);
  });

  it('should escape a double quote typed in the dimensions', () => {
    const svg = parseSvg(renderLabel({ ...screwSpec, dimensions: '1/4"' }, font));

    assert.deepEqual(textLinesOf(svg), ['1/4"', 'PZ2']);
  });

  it('should draw the text as outlines rather than text elements', () => {
    const svg = parseSvg(renderLabel(screwSpec, font));

    assert.equal(svg.getElementsByTagName('text').length, 0);
  });

  it('should close every contour of the text outlines', () => {
    const svg = parseSvg(renderLabel(screwSpec, font));

    for (const path of textPathsOf(svg)) {
      const contours = path.getAttribute('d').split('M').filter(Boolean);
      assert.ok(contours.length > 0);
      assert.ok(contours.every((contour) => contour.endsWith('Z')), `${path.getAttribute('aria-label')} has an open contour`);
    }
  });

  it('should write only valid numbers in the text outlines', () => {
    const svg = parseSvg(renderLabel(screwSpec, font));

    for (const path of textPathsOf(svg)) {
      assert.doesNotMatch(path.getAttribute('d'), /NaN|undefined|Infinity/, `${path.getAttribute('aria-label')} has an invalid number`);
    }
  });

  it('should keep a long hardware name inside the text zone', () => {
    const mollySpec = { ...screwSpec, hardwareType: 'mollyAnchor', drive: null, dimensions: '6x52' };
    const { textZone } = chooseLayout(mollySpec, font);
    const svg = parseSvg(renderLabel(mollySpec, font));

    for (const point of textPathsOf(svg).flatMap(onCurvePointsOf)) {
      assert.ok(isInsideZone(point, textZone), `(${point.x}, ${point.y}) is outside the text zone`);
    }
  });

  it('should round every coordinate to the micrometer', () => {
    const svgText = renderLabel({ ...screwSpec, hasFrame: true }, font);

    assert.doesNotMatch(svgText, /\d\.\d{4,}/);
  });
});
