import { findHardwareType } from '../catalog/hardwareTypes.js';
import { findDriveType, NO_DRIVE } from '../catalog/driveTypes.js';
import { findThreadLength, USUAL_THREAD_LENGTH } from '../catalog/threadLengths.js';
import { NO_WRENCH, wrenchSizes } from '../catalog/wrenchSizes.js';
import { findUsageType } from '../catalog/usageTypes.js';

export class LabelSpecError extends Error {
  constructor(field, reason, details = {}) {
    super(`Invalid label field "${field}": ${reason}`);
    this.name = 'LabelSpecError';
    this.field = field;
    this.reason = reason;
    Object.assign(this, details);
  }
}

const MINIMUM_LABEL_SIDE_MILLIMETERS = 5;
const DECIMAL_NOTATION = /^\d+([.,]\d+)?$/;

function isPositiveNumber(value) {
  return Number.isFinite(value) && value > 0;
}

function parseDecimal(text) {
  const trimmedText = text.trim();
  return DECIMAL_NOTATION.test(trimmedText) ? Number(trimmedText.replace(',', '.')) : NaN;
}

function readLabelSide(fields, fieldName) {
  const millimeters = parseDecimal(fields[fieldName]);
  if (!isPositiveNumber(millimeters)) {
    throw new LabelSpecError(fieldName, 'notAPositiveNumber');
  }
  if (millimeters < MINIMUM_LABEL_SIDE_MILLIMETERS) {
    throw new LabelSpecError(fieldName, 'tooSmall');
  }
  return millimeters;
}

function readHardwareType(fields) {
  const hardwareType = findHardwareType(fields.hardwareType);
  if (!hardwareType) {
    throw new LabelSpecError('hardwareType', 'unknown');
  }
  return hardwareType;
}

function readDriveType(fields, hardwareType) {
  if (!hardwareType.hasDrive) {
    throw new LabelSpecError('driveType', 'notApplicable');
  }
  const driveType = findDriveType(fields.driveType);
  if (!driveType) {
    throw new LabelSpecError('driveType', 'unknown');
  }
  return driveType;
}

function readDriveSize(fields, driveType) {
  if (!driveType.sizes.includes(fields.driveSize)) {
    throw new LabelSpecError('driveSize', 'unknown');
  }
  return fields.driveSize;
}

function readDrive(fields, hardwareType) {
  if (fields.driveType === NO_DRIVE) {
    return null;
  }
  const driveType = readDriveType(fields, hardwareType);
  return { type: driveType.key, size: readDriveSize(fields, driveType) };
}

function hasThreadChoice(hardwareType) {
  return hardwareType.usualThreadLength !== undefined;
}

function readChosenThreadLength(fields) {
  if (!findThreadLength(fields.threadLength)) {
    throw new LabelSpecError('threadLength', 'unknown');
  }
  return fields.threadLength;
}

function readThreadLength(fields, hardwareType) {
  if (fields.threadLength === USUAL_THREAD_LENGTH) {
    return hardwareType.usualThreadLength ?? null;
  }
  if (!hasThreadChoice(hardwareType)) {
    throw new LabelSpecError('threadLength', 'notApplicable');
  }
  return readChosenThreadLength(fields);
}

function readLostHead(fields, hardwareType) {
  if (fields.lostHead && !hardwareType.hasLostHead) {
    throw new LabelSpecError('lostHead', 'notApplicable');
  }
  return fields.lostHead;
}

function readRoundHead(fields, hardwareType) {
  if (fields.roundHead && !hardwareType.hasRoundHead) {
    throw new LabelSpecError('roundHead', 'notApplicable');
  }
  return fields.roundHead;
}

function readWrenchSize(fields, hardwareType) {
  if (fields.wrenchSize === NO_WRENCH) {
    return null;
  }
  if (!hardwareType.hasWrench) {
    throw new LabelSpecError('wrenchSize', 'notApplicable');
  }
  if (!wrenchSizes.includes(fields.wrenchSize)) {
    throw new LabelSpecError('wrenchSize', 'unknown');
  }
  return fields.wrenchSize;
}

const NON_PRINTABLE_CHARACTERS = /\p{C}/u;
const STANDALONE_ACCENT = /\p{M}/u;

function isEngravable(font, character) {
  return font.hasChar(character) && !STANDALONE_ACCENT.test(character);
}

function listUnengravableCharacters(font, text) {
  return [...new Set(text)].filter((character) => !isEngravable(font, character));
}

const ANY_KIND_OF_SPACE = /\p{Zs}/gu;

function normalizeTypedText(text) {
  return text.normalize('NFC').replace(ANY_KIND_OF_SPACE, ' ').trim();
}

const MAXIMUM_DIMENSIONS_LENGTH = 40;

function exceedsDimensionsLength(text) {
  return [...text].length > MAXIMUM_DIMENSIONS_LENGTH;
}

function readDimensions(fields, font) {
  const dimensions = normalizeTypedText(fields.dimensions);
  if (exceedsDimensionsLength(dimensions)) {
    throw new LabelSpecError('dimensions', 'tooLong');
  }
  if (NON_PRINTABLE_CHARACTERS.test(dimensions)) {
    throw new LabelSpecError('dimensions', 'nonPrintableCharacters');
  }
  const unengravableCharacters = listUnengravableCharacters(font, dimensions);
  if (unengravableCharacters.length > 0) {
    throw new LabelSpecError('dimensions', 'unengravableCharacters', { characters: unengravableCharacters });
  }
  return dimensions;
}

function hasUnknownUsage(usages) {
  return !Array.isArray(usages) || !usages.every((usage) => findUsageType(usage));
}

function hasDuplicatedUsage(usages) {
  return new Set(usages).size !== usages.length;
}

function readUsages(fields) {
  if (hasUnknownUsage(fields.usages)) {
    throw new LabelSpecError('usages', 'unknown');
  }
  if (hasDuplicatedUsage(fields.usages)) {
    throw new LabelSpecError('usages', 'duplicated');
  }
  return fields.usages;
}

export function readLabelSpec(fields, font) {
  const hardwareType = readHardwareType(fields);
  return {
    width: readLabelSide(fields, 'width'),
    height: readLabelSide(fields, 'height'),
    hardwareType: hardwareType.key,
    drive: readDrive(fields, hardwareType),
    threadLength: readThreadLength(fields, hardwareType),
    wrenchSize: readWrenchSize(fields, hardwareType),
    lostHead: readLostHead(fields, hardwareType),
    roundHead: readRoundHead(fields, hardwareType),
    dimensions: readDimensions(fields, font),
    hasFrame: fields.hasFrame,
    usages: readUsages(fields),
  };
}
