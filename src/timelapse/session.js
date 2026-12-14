// Pure time-lapse session state, solar-system trail history, and adaptive budget guard.

export const SIDEREAL_DAY_SECONDS = 86164.0905;
export const SIDEREAL_ANGULAR_SPEED_RAD_PER_S = (Math.PI * 2) / SIDEREAL_DAY_SECONDS;
export const SECONDS_PER_MINUTE = 60;
export const SECONDS_PER_HOUR = 3600;
export const SECONDS_PER_DAY = 24 * SECONDS_PER_HOUR;

// Centralized defaults tuned for desktop and VR; adjust after on-device Quest testing.
export const TIMELAPSE_CONFIG = Object.freeze({
  timeScale: 500,
  trailWindowVirtualSeconds: 6 * SECONDS_PER_HOUR, // Max ~90 deg arc at steady state
  planetTrailWindowVirtualSeconds: 6 * SECONDS_PER_HOUR,
  trailHalfLifeVirtualSeconds: 90 * SECONDS_PER_MINUTE, // ~10.8s real time at 500x (~22.5 deg)
  starTrailMaxLayerIndex: 5, // L0-L5 (Vmag <= 5.40, 2,355 stars)
  starTrailSegmentsPerStar: 36,
  starTrailBaseOpacity: 0.85,
  planetSampleIntervalVirtualSeconds: 180, // 3 virtual minutes (~0.75 deg)
  planetTrailMaxSamples: 240,
  planetTrailBaseOpacity: 0.92,
  sunMoonTrailWidthPx: 2.6,
  planetTrailWidthPx: 2.0,
  atmosphereCoarseWidth: 32,
  atmosphereCoarseHeight: 16,
  atmosphereCoarseViewSteps: 10,
  atmosphereCoarseSunSteps: 6,
  atmosphereSunAltStepDeg: 1.5,
  atmosphereSunAzStepDeg: 3.0,
  atmosphereDeepNightSunAltDeg: -18.0,
  atmosphereBudgetMs: 80,
  atmosphereSlowStrikesLimit: 2,
  hudMinUpdateIntervalMs: 120,
});

function pad2(value) {
  return String(Math.max(0, Math.floor(value))).padStart(2, '0');
}

export function formatLocalDateTime(date) {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

export function formatTimelapseElapsed(elapsedVirtualSeconds, timeScale = TIMELAPSE_CONFIG.timeScale) {
  const clampedSeconds = Math.max(0, Number(elapsedVirtualSeconds) || 0);
  const totalMinutes = Math.floor(clampedSeconds / SECONDS_PER_MINUTE);
  const days = Math.floor(totalMinutes / (24 * 60));
  const remMinutes = totalMinutes % (24 * 60);
  const hours = Math.floor(remMinutes / 60);
  const minutes = remMinutes % 60;
  const roundedScale = Math.round(timeScale);
  const scaleLabel = Math.abs(timeScale - roundedScale) < 1e-6
    ? `x${roundedScale}`
    : `x${timeScale}`;
  if (days > 0) {
    return `+${days}d ${pad2(hours)}h ${pad2(minutes)}m (${scaleLabel})`;
  }
  return `+${pad2(hours)}h ${pad2(minutes)}m (${scaleLabel})`;
}

export function formatTimelapseHudText(currentDate, elapsedVirtualSeconds, timeScale = TIMELAPSE_CONFIG.timeScale) {
  return `${formatLocalDateTime(currentDate)}  ${formatTimelapseElapsed(elapsedVirtualSeconds, timeScale)}`;
}

function normalizeDirection(dir) {
  const x = Number(dir[0]) || 0;
  const y = Number(dir[1]) || 0;
  const z = Number(dir[2]) || 0;
  const len = Math.hypot(x, y, z);
  if (len <= 1e-12) return [0, 1, 0];
  return [x / len, y / len, z / len];
}

function lerpNormalizedDirection(a, b, t) {
  const clamped = Math.max(0, Math.min(1, t));
  return normalizeDirection([
    a[0] + (b[0] - a[0]) * clamped,
    a[1] + (b[1] - a[1]) * clamped,
    a[2] + (b[2] - a[2]) * clamped,
  ]);
}

export class AdaptiveBudgetGuard {
  constructor({ budgetMs, slowStrikesLimit = 2 } = {}) {
    this.budgetMs = Math.max(1, Number(budgetMs) || 1);
    this.slowStrikesLimit = Math.max(1, Math.floor(Number(slowStrikesLimit) || 1));
    this.consecutiveSlowStrikes = 0;
    this.fallenBack = false;
  }

  recordElapsedMs(elapsedMs) {
    if (this.fallenBack) return true;
    const ms = Number(elapsedMs);
    if (!Number.isFinite(ms)) return false;
    if (ms > this.budgetMs) {
      this.consecutiveSlowStrikes += 1;
      if (this.consecutiveSlowStrikes >= this.slowStrikesLimit) {
        this.fallenBack = true;
      }
    } else {
      this.consecutiveSlowStrikes = 0;
    }
    return this.fallenBack;
  }

  forceFallback() {
    this.fallenBack = true;
  }
}

export class TimelapseSession {
  constructor({ startDate = new Date(), startPerfMs = 0, config = {} } = {}) {
    this.config = { ...TIMELAPSE_CONFIG, ...config };
    this.startEpochMs = startDate instanceof Date ? startDate.getTime() : Number(startDate);
    this.startPerfMs = Number(startPerfMs) || 0;
    this.elapsedVirtualSeconds = 0;
    this.currentDate = new Date(this.startEpochMs);
    this._bodyTrails = new Map();
    this.atmosphereGuard = new AdaptiveBudgetGuard({
      budgetMs: this.config.atmosphereBudgetMs,
      slowStrikesLimit: this.config.atmosphereSlowStrikesLimit,
    });
  }

  advanceToPerfMs(nowPerfMs) {
    const realElapsedSeconds = Math.max(0, ((Number(nowPerfMs) || 0) - this.startPerfMs) / 1000);
    return this.advanceToElapsedVirtualSeconds(realElapsedSeconds * this.config.timeScale);
  }

  advanceToElapsedVirtualSeconds(targetVirtualSeconds) {
    const clamped = Math.max(this.elapsedVirtualSeconds, Number(targetVirtualSeconds) || 0);
    this.elapsedVirtualSeconds = clamped;
    this.currentDate = new Date(this.startEpochMs + clamped * 1000);
    this._pruneExpiredBodySamples();
    return this.currentDate;
  }

  get starTrailAngleRad() {
    const spanSeconds = Math.min(this.elapsedVirtualSeconds, this.config.trailWindowVirtualSeconds);
    return Math.max(0, spanSeconds) * SIDEREAL_ANGULAR_SPEED_RAD_PER_S;
  }

  get starTrailMaxAngleRad() {
    return Math.max(1e-6, this.config.trailWindowVirtualSeconds) * SIDEREAL_ANGULAR_SPEED_RAD_PER_S;
  }

  get starTrailHalfLifeAngleRad() {
    return Math.max(1e-6, this.config.trailHalfLifeVirtualSeconds) * SIDEREAL_ANGULAR_SPEED_RAD_PER_S;
  }

  recordBodySample(bodyKey, direction) {
    const dir = normalizeDirection(direction);
    const nowT = this.elapsedVirtualSeconds;
    let state = this._bodyTrails.get(bodyKey);
    if (!state) {
      state = {
        samples: [{ t: nowT, dir }],
        latest: { t: nowT, dir },
      };
      this._bodyTrails.set(bodyKey, state);
      return;
    }
    state.latest = { t: nowT, dir };
    const lastCommitted = state.samples[state.samples.length - 1];
    if (!lastCommitted || (nowT - lastCommitted.t) >= this.config.planetSampleIntervalVirtualSeconds) {
      state.samples.push({ t: nowT, dir });
      while (state.samples.length > this.config.planetTrailMaxSamples) {
        state.samples.shift();
      }
    }
    this._pruneBodyState(state, nowT);
  }

  _pruneExpiredBodySamples() {
    const nowT = this.elapsedVirtualSeconds;
    for (const state of this._bodyTrails.values()) {
      this._pruneBodyState(state, nowT);
    }
  }

  _pruneBodyState(state, nowT) {
    const cutoff = nowT - this.config.planetTrailWindowVirtualSeconds;
    // Keep one sample at or immediately before cutoff for smooth tail interpolation.
    while (state.samples.length >= 2 && state.samples[1].t <= cutoff) {
      state.samples.shift();
    }
  }

  // Returns ordered points from tail (progress=1) to head (progress=0).
  getBodyTrailPoints(bodyKey) {
    const state = this._bodyTrails.get(bodyKey);
    if (!state || !state.latest) return [];
    const nowT = this.elapsedVirtualSeconds;
    const windowSeconds = Math.max(1e-6, this.config.planetTrailWindowVirtualSeconds);
    const cutoff = Math.max(0, nowT - windowSeconds);
    const points = [];

    const samples = state.samples;
    for (let i = 0; i < samples.length; i += 1) {
      const sample = samples[i];
      if (sample.t < cutoff) {
        const next = samples[i + 1] ?? state.latest;
        if (next && next.t > cutoff) {
          const span = next.t - sample.t;
          const frac = span > 1e-9 ? (cutoff - sample.t) / span : 1;
          points.push({
            dir: lerpNormalizedDirection(sample.dir, next.dir, frac),
            progress: 1,
          });
        }
        continue;
      }
      const age = Math.max(0, nowT - sample.t);
      points.push({
        dir: sample.dir,
        progress: Math.min(1, age / windowSeconds),
      });
    }

    const lastPoint = points[points.length - 1];
    const lastCommitted = samples[samples.length - 1];
    if (!lastCommitted || state.latest.t > lastCommitted.t + 1e-6 || !lastPoint) {
      points.push({
        dir: state.latest.dir,
        progress: 0,
      });
    } else {
      lastPoint.dir = state.latest.dir;
      lastPoint.progress = 0;
    }

    return points.length >= 2 ? points : [];
  }

  formatHudText() {
    return formatTimelapseHudText(
      this.currentDate,
      this.elapsedVirtualSeconds,
      this.config.timeScale,
    );
  }
}
