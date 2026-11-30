import { aspectRatioOf, placeTogetherInBox } from './contours.js';
import { screw } from './hardware/screw.js';
import { nail } from './hardware/nail.js';
import { bolt } from './hardware/bolt.js';
import { nut } from './hardware/nut.js';
import { hook } from './hardware/hook.js';
import { eyeScrew } from './hardware/eyeScrew.js';
import { wallPlug } from './hardware/wallPlug.js';
import { mollyAnchor } from './hardware/mollyAnchor.js';
import { washer } from './hardware/washer.js';
import { threadedRod } from './hardware/threadedRod.js';
import { rivet } from './hardware/rivet.js';
import { anchorBolt } from './hardware/anchorBolt.js';
import { lagScrew } from './hardware/lagScrew.js';
import { squareHook } from './hardware/squareHook.js';
import { hammerPlug } from './hardware/hammerPlug.js';

const HARDWARE_ICONS = {
  screw, nail, bolt, nut, hook, eyeScrew, wallPlug, mollyAnchor, washer, threadedRod, rivet, anchorBolt,
  lagScrew, squareHook, hammerPlug,
};

function hardwareIconOf(hardwareTypeKey) {
  if (!Object.hasOwn(HARDWARE_ICONS, hardwareTypeKey)) {
    throw new Error(`No icon for hardware type: ${hardwareTypeKey}`);
  }
  return HARDWARE_ICONS[hardwareTypeKey];
}

export function drawHardwareIcon(hardwareTypeKey, options = {}) {
  return hardwareIconOf(hardwareTypeKey).draw(options);
}

export function thinnestHardwareDetail(hardwareTypeKey, options = {}) {
  const { thinnestDetail, thinnestDetailFor } = hardwareIconOf(hardwareTypeKey);
  return thinnestDetailFor ? thinnestDetailFor(options) : thinnestDetail;
}

export function aspectRatioOfHardwareIcon(hardwareTypeKey) {
  const { outline, strokes } = drawHardwareIcon(hardwareTypeKey);
  return aspectRatioOf([outline, strokes]);
}

export function drawHardwareIconInBox(hardwareTypeKey, box, options) {
  const { outline, strokes } = drawHardwareIcon(hardwareTypeKey, options);
  const { placedDrawings: [placedOutline, placedStrokes], scale } = placeTogetherInBox([outline, strokes], box);
  return { outline: placedOutline, strokes: placedStrokes, scale };
}
