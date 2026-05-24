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

export function classifyState(snapshot: BiometricSnapshot): StressClassification {
  const { fear, tension, flatAffect, relaxed, confidence } = snapshot;

  if (fear > 0.6 || tension > 0.7) {
    return {
      state: 'panic',
      confidence,
      description: 'High acute stress detected',
      wellnessPercentage: Math.round((1 - Math.max(fear, tension)) * 100),
    };
  }

  if (fear > 0.35 || tension > 0.45) {
    return {
      state: 'anxiety',
      confidence,
      description: 'Elevated anxiety signals detected',
      wellnessPercentage: Math.round(((1 - fear) * 0.5 + (1 - tension) * 0.5) * 100),
    };
  }

  if (flatAffect > 0.5 || relaxed < 0.3) {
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
  return {
    fear: Math.random() * 0.3,
    tension: Math.random() * 0.3,
    flatAffect: Math.random() * 0.2,
    relaxed: 0.6 + Math.random() * 0.4,
    confidence: 0.5 + Math.random() * 0.3,
  };
}
