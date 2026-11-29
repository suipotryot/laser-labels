export const USUAL_THREAD_LENGTH = '';
export const PARTIAL_THREAD = 'partial';
export const FULL_THREAD = 'full';

export const threadLengths = [
  { key: PARTIAL_THREAD },
  { key: FULL_THREAD },
];

export function findThreadLength(key) {
  return threadLengths.find((threadLength) => threadLength.key === key);
}
