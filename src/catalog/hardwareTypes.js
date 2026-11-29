export const hardwareTypes = [
  { key: 'screw', hasDrive: true, defaultThread: 'partial' },
  { key: 'nail', hasDrive: false },
  { key: 'bolt', hasDrive: false, defaultThread: 'full' },
  { key: 'nut', hasDrive: false },
  { key: 'hook', hasDrive: false, defaultThread: 'full' },
  { key: 'eyeScrew', hasDrive: false },
  { key: 'wallPlug', hasDrive: false },
  { key: 'mollyAnchor', hasDrive: false },
  { key: 'washer', hasDrive: false },
  { key: 'threadedRod', hasDrive: false },
  { key: 'rivet', hasDrive: false },
  { key: 'anchorBolt', hasDrive: false },
  { key: 'lagScrew', hasDrive: false, defaultThread: 'partial' },
  { key: 'squareHook', hasDrive: false, defaultThread: 'full' },
  { key: 'hammerPlug', hasDrive: false },
];

export function findHardwareType(key) {
  return hardwareTypes.find((hardwareType) => hardwareType.key === key);
}
