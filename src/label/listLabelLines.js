import { COLUMNS } from './layout.js';

const DIMENSIONS_SCALE = 1.5;

export function dimensionsLine(spec) {
  return spec.dimensions ? { text: spec.dimensions, scale: DIMENSIONS_SCALE } : null;
}

export function driveLine(spec) {
  return spec.drive ? { text: spec.drive.size, leadingIcon: spec.drive.type } : null;
}

export function listLabelLines(spec) {
  return [dimensionsLine(spec), driveLine(spec)].filter(Boolean);
}

export function listTextZoneLines(spec, orientation) {
  return orientation === COLUMNS ? [dimensionsLine(spec)].filter(Boolean) : listLabelLines(spec);
}

export function listColumnTexts(spec) {
  return [spec.drive?.size, spec.wrenchSize].filter(Boolean);
}
