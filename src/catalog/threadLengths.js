export const NO_THREAD_CHOICE = '';

export const threadLengths = [
  { key: 'partial' },
  { key: 'full' },
];

export function findThreadLength(key) {
  return threadLengths.find((threadLength) => threadLength.key === key);
}
