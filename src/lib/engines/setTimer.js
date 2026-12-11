/** SET-LOOM timing + THE LIGHT schedule. Mirror of python_laugh/settimer.py. */
export const DEFAULT_WPM = 130.0;
export const DEFAULT_LAUGH_BUFFER = 2.5;
export const GREEN_FRACTION = 0.7;
export const YELLOW_FRACTION = 0.9;

export function bitSeconds(words, laughLines, wpm = DEFAULT_WPM, laughBuffer = DEFAULT_LAUGH_BUFFER) {
  return (words / wpm) * 60.0 + laughLines * laughBuffer;
}

export function setSeconds(bits, wpm = DEFAULT_WPM, laughBuffer = DEFAULT_LAUGH_BUFFER) {
  return bits.reduce((sum, b) => sum + bitSeconds(b.words, b.laughLines, wpm, laughBuffer), 0);
}

export function lightSchedule(slotSeconds) {
  return {
    green: 0,
    yellow: slotSeconds * GREEN_FRACTION,
    red: slotSeconds * YELLOW_FRACTION,
    blackout: slotSeconds
  };
}

export function zoneAt(elapsedSeconds, slotSeconds) {
  if (elapsedSeconds >= slotSeconds) return 'blackout';
  if (elapsedSeconds >= slotSeconds * YELLOW_FRACTION) return 'red';
  if (elapsedSeconds >= slotSeconds * GREEN_FRACTION) return 'yellow';
  return 'green';
}

export function verdict(totalSeconds, slotSeconds) {
  return {
    zone: zoneAt(totalSeconds, slotSeconds),
    secondsToRed: Math.max(0, slotSeconds * YELLOW_FRACTION - totalSeconds)
  };
}

/** 248.5 -> '4:08.5' */
export function clock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export function countWords(text) {
  const trimmed = String(text || '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}
