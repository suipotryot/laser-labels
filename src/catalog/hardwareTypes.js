export const hardwareTypes = [
  { key: 'screw', hasDrive: true, usualThreadLength: 'full', hasRoundHead: true },
  { key: 'nail', hasDrive: false, hasLostHead: true },
  { key: 'bolt', hasDrive: false, usualThreadLength: 'full', hasWrench: true, hasRoundHead: true },
  { key: 'nut', hasDrive: false, hasWrench: true },
  { key: 'hook', hasDrive: false, usualThreadLength: 'full' },
  { key: 'eyeScrew', hasDrive: false },
  { key: 'wallPlug', hasDrive: false },
  { key: 'mollyAnchor', hasDrive: false },
  { key: 'washer', hasDrive: false },
  { key: 'threadedRod', hasDrive: false },
  { key: 'rivet', hasDrive: false },
  { key: 'anchorBolt', hasDrive: false },
  { key: 'lagScrew', hasDrive: false, usualThreadLength: 'full', hasWrench: true },
  { key: 'squareHook', hasDrive: false, usualThreadLength: 'full' },
  { key: 'hammerPlug', hasDrive: false },
];

export function findHardwareType(key) {
  return hardwareTypes.find((hardwareType) => hardwareType.key === key);
}
