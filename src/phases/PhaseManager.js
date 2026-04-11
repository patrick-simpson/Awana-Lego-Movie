import { PHASES, PHASE_1_START, PHASE_2_START, PHASE_3_START, PHASE_1_BG, PHASE_2_BG_END } from '../constants.js';
import { PHASE_1_CONFIG, PHASE_2_CONFIG, PHASE_3_CONFIG } from './phaseConfigs.js';
import { lerpColor } from '../rendering/colorUtils.js';

// State machine managing the countdown timer and phase transitions.
// Uses performance.now() for drift-proof wall-clock accuracy.
export class PhaseManager {
  constructor() {
    this.phase = PHASES.WAITING;
    this.totalSeconds = PHASE_1_START;
    this.remainingSeconds = this.totalSeconds;
    this.startTime = null;
    this.lastTickSecond = -1;
    this.speedMultiplier = 1;
    this.prevMinute = -1;
  }

  start(speedMultiplier = 1) {
    this.speedMultiplier = speedMultiplier;
    this.phase = PHASES.PHASE_1;
    this.startTime = performance.now();
    this.remainingSeconds = this.totalSeconds;
    this.lastTickSecond = this.totalSeconds;
    this.prevMinute = Math.floor(this.totalSeconds / 60);
  }

  // Returns { ticked, phaseChanged, minuteChanged } indicators
  update(now) {
    if (this.phase === PHASES.WAITING || this.phase === PHASES.FINALE || this.phase === PHASES.PLAYING) {
      return { ticked: false, phaseChanged: false, minuteChanged: false };
    }

    const elapsed = ((now - this.startTime) / 1000) * this.speedMultiplier;
    this.remainingSeconds = Math.max(0, this.totalSeconds - Math.floor(elapsed));

    let phaseChanged = false;
    const prevPhase = this.phase;

    // Phase transitions
    if (this.remainingSeconds <= 0) {
      this.phase = PHASES.FINALE;
      phaseChanged = true;
      return { ticked: true, phaseChanged, minuteChanged: false };
    } else if (this.remainingSeconds <= PHASE_3_START && this.phase !== PHASES.PHASE_3) {
      this.phase = PHASES.PHASE_3;
      phaseChanged = prevPhase !== PHASES.PHASE_3;
    } else if (this.remainingSeconds <= PHASE_2_START && this.phase !== PHASES.PHASE_2 && this.phase !== PHASES.PHASE_3) {
      this.phase = PHASES.PHASE_2;
      phaseChanged = prevPhase !== PHASES.PHASE_2;
    }

    // Detect second tick
    const ticked = this.remainingSeconds !== this.lastTickSecond;
    const currentMinute = Math.floor(this.remainingSeconds / 60);
    const minuteChanged = ticked && currentMinute !== this.prevMinute;

    if (ticked) {
      this.lastTickSecond = this.remainingSeconds;
      this.prevMinute = currentMinute;
    }

    return { ticked, phaseChanged, minuteChanged };
  }

  getTimeString() {
    const m = Math.floor(this.remainingSeconds / 60);
    const s = this.remainingSeconds % 60;
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  }

  getPhaseConfig() {
    switch (this.phase) {
      case PHASES.PHASE_1: return PHASE_1_CONFIG;
      case PHASES.PHASE_2: return PHASE_2_CONFIG;
      case PHASES.PHASE_3: return PHASE_3_CONFIG;
      default: return PHASE_1_CONFIG;
    }
  }

  // Compute the background color for the current phase/time
  getBackgroundColor() {
    switch (this.phase) {
      case PHASES.PHASE_1:
        return `rgb(${PHASE_1_BG.r},${PHASE_1_BG.g},${PHASE_1_BG.b})`;

      case PHASES.PHASE_2: {
        // Interpolate from phase 1 color to black over the 9-minute phase 2 duration
        const progress = 1 - ((this.remainingSeconds - PHASE_3_START) / (PHASE_2_START - PHASE_3_START));
        return lerpColor(PHASE_1_BG, PHASE_2_BG_END, progress);
      }

      case PHASES.PHASE_3:
      case PHASES.FINALE:
        return '#000000';

      default:
        return `rgb(${PHASE_1_BG.r},${PHASE_1_BG.g},${PHASE_1_BG.b})`;
    }
  }
}
