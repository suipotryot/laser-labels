import { buildLabelFieldsQuery } from './labelFieldsQuery.js';

export function buildPageUrl(currentHref, fields) {
  const url = new URL(currentHref);
  url.search = buildLabelFieldsQuery(fields);
  return url.href;
}
