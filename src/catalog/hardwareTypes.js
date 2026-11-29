export const hardwareTypes = [
  { key: 'screw', hasDrive: true, usualThreadLength: 'partial' },
  { key: 'nail', hasDrive: false },
  { key: 'bolt', hasDrive: false, usualThreadLength: 'full' },
  { key: 'nut', hasDrive: false },
  { key: 'hook', hasDrive: false, usualThreadLength: 'full' },
  { key: 'eyeScrew', hasDrive: false },
  { key: 'wallPlug', hasDrive: false },
  { key: 'mollyAnchor', hasDrive: false },
  { key: 'washer', hasDrive: false },
  { key: 'threadedRod', hasDrive: false },
  { key: 'rivet', hasDrive: false },
  { key: 'anchorBolt', hasDrive: false },
  { key: 'lagScrew', hasDrive: false, usualThreadLength: 'partial' },
  { key: 'squareHook', hasDrive: false, usualThreadLength: 'full' },
  { key: 'hammerPlug', hasDrive: false },
];

export function findHardwareType(key) {
  return hardwareTypes.find((hardwareType) => hardwareType.key === key);
}
