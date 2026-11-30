import { NO_DRIVE } from '../catalog/driveTypes.js';
import { NO_WRENCH } from '../catalog/wrenchSizes.js';
import { USUAL_THREAD_LENGTH } from '../catalog/threadLengths.js';
import { LabelSpecError } from './labelSpec.js';

function readRequired(searchParams, field) {
  const value = searchParams.get(field);
  if (value === null) {
    throw new LabelSpecError(field, 'missing');
  }
  return value;
}

function readDriveType(searchParams) {
  if (searchParams.has('driveSize') && !searchParams.has('driveType')) {
    throw new LabelSpecError('driveType', 'missing');
  }
  return searchParams.get('driveType') ?? NO_DRIVE;
}

function readBoolean(searchParams, field) {
  const value = searchParams.get(field) ?? 'false';
  if (value !== 'true' && value !== 'false') {
    throw new LabelSpecError(field, 'invalid');
  }
  return value === 'true';
}

function readUsages(searchParams) {
  const usages = searchParams.get('usages');
  return usages ? usages.split(',') : [];
}

export function readLabelFieldsFromQuery(queryString) {
  const searchParams = new URLSearchParams(queryString);
  return {
    width: readRequired(searchParams, 'width'),
    height: readRequired(searchParams, 'height'),
    hardwareType: readRequired(searchParams, 'hardwareType'),
    driveType: readDriveType(searchParams),
    driveSize: searchParams.get('driveSize') ?? '',
    threadLength: searchParams.get('threadLength') ?? USUAL_THREAD_LENGTH,
    wrenchSize: searchParams.get('wrenchSize') ?? NO_WRENCH,
    lostHead: readBoolean(searchParams, 'lostHead'),
    roundHead: readBoolean(searchParams, 'roundHead'),
    dimensions: searchParams.get('dimensions') ?? '',
    hasFrame: readBoolean(searchParams, 'hasFrame'),
    usages: readUsages(searchParams),
  };
}

export function buildLabelFieldsQuery(fields) {
  return new URLSearchParams({
    ...fields,
    usages: fields.usages.join(','),
  }).toString();
}
