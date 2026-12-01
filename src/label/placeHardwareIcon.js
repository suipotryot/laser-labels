import { chooseLayout } from './chooseLayout.js';
import { splitIconZoneFor } from './splitIconZone.js';
import { drawHardwareIconInBox } from '../icons/hardwareIcons.js';

export function placeHardwareIcon(spec, font) {
  const { drawingZone } = splitIconZoneFor(spec, chooseLayout(spec, font));
  const { threadLength, lostHead, roundHead } = spec;
  return drawHardwareIconInBox(spec.hardwareType, drawingZone, { threadLength, lostHead, roundHead });
}
