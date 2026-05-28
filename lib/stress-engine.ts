export type MentalState = 'panic' | 'anxiety' | 'depression' | 'baseline';

export interface BiometricSnapshot {
  heartRate?: number;
  hrv?: number;
  fear: number;       // 0-1
  tension: number;    // 0-1
  flatAffect: number; // 0-1
  relaxed: number;    // 0-1
  confidence: number; // 0-1
}

export interface StressClassification {
  state: MentalState;
  confidence: number;
  description: string;
  wellnessPercentage: number;
}

// sensitivity 1-5: higher means lower thresholds (more sensitive to stress signals)
// wellnessScore (0-100) from Gemini: when provided, used as primary classifier
export function classifyState(
  snapshot: BiometricSnapshot,
  sensitivity: 1 | 2 | 3 | 4 | 5 = 3,
  wellnessScore?: number,
): StressClassification {
  const { fear, tension, flatAffect, relaxed, confidence } = snapshot;

  // When Gemini provides a holistic wellnessScore, use it as primary signal.
  // Emotion scores are more reliable as tiebreakers than as primary classifiers
  // because Gemini calibrates face images conservatively (fear 0.2–0.4 for a
  // worried face never reaches the old 0.6+ threshold).
  if (typeof wellnessScore === 'number') {
    if (wellnessScore < 35) {
      return {
        state: 'panic',
        confidence,
        description: fear > 0.4 ? 'Signs of fear or acute distress detected' : 'High stress and tension detected',
        wellnessPercentage: wellnessScore,
      };
    }
    if (wellnessScore < 52) {
      return {
        state: 'anxiety',
        confidence,
        description: tension > 0.3 ? 'You look tense and worried' : 'Elevated stress signals detected',
        wellnessPercentage: wellnessScore,
      };
    }
    if (wellnessScore < 68) {
      return {
        state: 'depression',
        confidence,
        description: flatAffect > 0.3 ? 'You look tired and drained' : 'Low energy and mild tension detected',
        wellnessPercentage: wellnessScore,
      };
    }
    return {
      state: 'baseline',
      confidence,
      description: relaxed > 0.7 ? 'You look calm and at ease' : 'Balanced and calm',
      wellnessPercentage: wellnessScore,
    };
  }

  // Fallback: emotion-threshold path used when no wellnessScore (e.g. wearable-only)
  const mult = 1.3 - (sensitivity - 1) * 0.15;

  if (fear > 0.6 * mult || tension > 0.7 * mult) {
    return {
      state: 'panic',
      confidence,
      description: 'High acute stress detected',
      wellnessPercentage: Math.round((1 - Math.max(fear, tension)) * 100),
    };
  }

  if (fear > 0.35 * mult || tension > 0.45 * mult) {
    return {
      state: 'anxiety',
      confidence,
      description: 'Elevated anxiety signals detected',
      wellnessPercentage: Math.round(((1 - fear) * 0.5 + (1 - tension) * 0.5) * 100),
    };
  }

  if (flatAffect > 0.5 * mult || relaxed < 0.3 / mult) {
    return {
      state: 'depression',
      confidence,
      description: 'Low energy and flat affect detected',
      wellnessPercentage: Math.round((relaxed * 0.6 + (1 - flatAffect) * 0.4) * 100),
    };
  }

  return {
    state: 'baseline',
    confidence,
    description: 'Balanced and calm',
    wellnessPercentage: Math.round((relaxed * 0.7 + (1 - tension) * 0.3) * 100),
  };
}

export function generateMockSnapshot(): BiometricSnapshot {
  // Cycle through all states so dev mode exercises every result screen
  const r = Math.random();
  if (r < 0.25) {
    // panic
    return { fear: 0.65 + Math.random() * 0.3, tension: 0.6 + Math.random() * 0.3, flatAffect: 0.2, relaxed: 0.1 + Math.random() * 0.2, confidence: 0.7 + Math.random() * 0.2 };
  }
  if (r < 0.5) {
    // anxiety
    return { fear: 0.2 + Math.random() * 0.25, tension: 0.3 + Math.random() * 0.25, flatAffect: 0.2, relaxed: 0.3 + Math.random() * 0.2, confidence: 0.6 + Math.random() * 0.2 };
  }
  if (r < 0.75) {
    // depression / tired
    return { fear: 0.05, tension: 0.1 + Math.random() * 0.15, flatAffect: 0.4 + Math.random() * 0.3, relaxed: 0.2 + Math.random() * 0.2, confidence: 0.5 + Math.random() * 0.2 };
  }
  // baseline
  return { fear: 0.02 + Math.random() * 0.08, tension: 0.05 + Math.random() * 0.1, flatAffect: 0.05 + Math.random() * 0.1, relaxed: 0.7 + Math.random() * 0.3, confidence: 0.7 + Math.random() * 0.2 };
}
