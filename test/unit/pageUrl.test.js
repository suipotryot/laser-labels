import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildPageUrl } from '../../src/label/pageUrl.js';
import { readLabelFieldsFromQuery } from '../../src/label/labelFieldsQuery.js';

const fields = {
  width: '60',
  height: '20',
  hardwareType: 'screw',
  driveType: 'pozidriv',
  driveSize: 'PZ2',
  threadLength: 'partial',
  wrenchSize: '',
  lostHead: true,
  roundHead: true,
  dimensions: '3,5x50 & plus',
  hasFrame: true,
  usages: ['metal'],
};

describe('buildPageUrl', () => {
  it('should keep the origin and the path of the current page', () => {
    const url = new URL(buildPageUrl('https://example.org/laser-labels/?old=1#top', fields));

    assert.equal(url.origin, 'https://example.org');
    assert.equal(url.pathname, '/laser-labels/');
  });

  it('should describe the fields so that reading them back gives the same fields', () => {
    const url = new URL(buildPageUrl('https://example.org/', fields));

    assert.deepEqual(readLabelFieldsFromQuery(url.search), fields);
  });

  it('should replace the previous query instead of adding to it, and leave the image mode out', () => {
    const url = new URL(buildPageUrl('https://example.org/?mode=image&width=10', fields));

    assert.equal(url.searchParams.has('mode'), false);
    assert.deepEqual(url.searchParams.getAll('width'), ['60']);
  });
});
