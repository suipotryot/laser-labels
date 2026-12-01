import { capHeightPerFontSize } from './fontMetrics.js';

const MINIMUM_READABLE_CAP_HEIGHT_MILLIMETERS = 1.5;

export function isTextTooSmallToRead(font, { fontSize }) {
  return fontSize * capHeightPerFontSize(font) < MINIMUM_READABLE_CAP_HEIGHT_MILLIMETERS;
}
