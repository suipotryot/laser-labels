import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { NO_DRIVE } from '../../src/catalog/driveTypes.js';
import { NO_WRENCH } from '../../src/catalog/wrenchSizes.js';
import { USUAL_THREAD_LENGTH } from '../../src/catalog/threadLengths.js';
import { LabelSpecError } from '../../src/label/labelSpec.js';
import { buildLabelFieldsQuery, readLabelFieldsFromQuery } from '../../src/label/labelFieldsQuery.js';

describe('readLabelFieldsFromQuery', () => {
  it('should read every form field from the query string', () => {
    const queryString = '?width=60&height=20&hardwareType=screw&driveType=pozidriv&driveSize=PZ2&threadLength=full&wrenchSize=13&lostHead=true&roundHead=true&dimensions=3%2C5x50&hasFrame=true&usages=metal,outdoor';

    assert.deepEqual(readLabelFieldsFromQuery(queryString), {
      width: '60',
      height: '20',
      hardwareType: 'screw',
      driveType: 'pozidriv',
      driveSize: 'PZ2',
      threadLength: 'full',
      wrenchSize: '13',
      lostHead: true,
      roundHead: true,
      dimensions: '3,5x50',
      hasFrame: true,
      usages: ['metal', 'outdoor'],
    });
  });

  it('should default the optional fields to an empty form', () => {
    assert.deepEqual(readLabelFieldsFromQuery('?width=60&height=20&hardwareType=washer'), {
      width: '60',
      height: '20',
      hardwareType: 'washer',
      driveType: NO_DRIVE,
      driveSize: '',
      threadLength: USUAL_THREAD_LENGTH,
      wrenchSize: NO_WRENCH,
      lostHead: false,
      roundHead: false,
      dimensions: '',
      hasFrame: false,
      usages: [],
    });
  });

  for (const field of ['width', 'height', 'hardwareType']) {
    it(`should refuse a query without the required ${field}`, () => {
      const searchParams = new URLSearchParams({ width: '60', height: '20', hardwareType: 'washer' });
      searchParams.delete(field);

      assert.throws(
        () => readLabelFieldsFromQuery(searchParams.toString()),
        (error) => error instanceof LabelSpecError && error.field === field && error.reason === 'missing',
      );
    });
  }

  it('should refuse a frame that is neither true nor false', () => {
    assert.throws(
      () => readLabelFieldsFromQuery('?width=60&height=20&hardwareType=washer&hasFrame=yes'),
      (error) => error instanceof LabelSpecError && error.field === 'hasFrame' && error.reason === 'invalid',
    );
  });

  it('should refuse a drive size given without any drive type', () => {
    assert.throws(
      () => readLabelFieldsFromQuery('?width=60&height=20&hardwareType=screw&driveSize=PZ2'),
      (error) => error instanceof LabelSpecError && error.field === 'driveType' && error.reason === 'missing',
    );
  });

  it('should refuse a round head that is neither true nor false', () => {
    assert.throws(
      () => readLabelFieldsFromQuery('?width=60&height=20&hardwareType=screw&roundHead=maybe'),
      (error) => error instanceof LabelSpecError && error.field === 'roundHead' && error.reason === 'invalid',
    );
  });

  it('should refuse a lost head that is neither true nor false', () => {
    assert.throws(
      () => readLabelFieldsFromQuery('?width=60&height=20&hardwareType=nail&lostHead=maybe'),
      (error) => error instanceof LabelSpecError && error.field === 'lostHead' && error.reason === 'invalid',
    );
  });
});

describe('buildLabelFieldsQuery', () => {
  it('should build a query that readLabelFieldsFromQuery reads back to the same fields', () => {
    const fields = {
      width: '60',
      height: '20',
      hardwareType: 'screw',
      driveType: 'pozidriv',
      driveSize: 'PZ2',
      threadLength: 'partial',
      wrenchSize: '17',
      lostHead: true,
      roundHead: true,
      dimensions: '3,5x50 & plus',
      hasFrame: true,
      usages: ['metal', 'outdoor'],
    };

    assert.deepEqual(readLabelFieldsFromQuery(buildLabelFieldsQuery(fields)), fields);
  });
});
