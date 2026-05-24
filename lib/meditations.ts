export interface Meditation {
  id: string;
  title: string;
  subtitle: string;
  duration: string;
  icon: string;
  color: string;
}

export const MEDITATIONS: Meditation[] = [
  {
    id: 'morning-clarity',
    title: 'Morning Clarity',
    subtitle: 'Start your day with a clear, calm mind',
    duration: '10 min',
    icon: '☀️',
    color: '#f59e0b',
  },
  {
    id: 'anxiety-relief',
    title: 'Anxiety Relief',
    subtitle: 'Ground yourself and ease anxious thoughts',
    duration: '15 min',
    icon: '🌊',
    color: '#4361ee',
  },
  {
    id: 'deep-sleep',
    title: 'Deep Sleep',
    subtitle: 'Drift into restful, restorative sleep',
    duration: '20 min',
    icon: '🌙',
    color: '#7c3aed',
  },
  {
    id: 'stress-release',
    title: 'Stress Release',
    subtitle: 'Let go of tension from your body and mind',
    duration: '12 min',
    icon: '🧘',
    color: '#9d4edd',
  },
  {
    id: 'focus-flow',
    title: 'Focus Flow',
    subtitle: 'Sharpen your concentration and enter flow state',
    duration: '8 min',
    icon: '🎯',
    color: '#2dd4bf',
  },
  {
    id: 'evening-unwind',
    title: 'Evening Unwind',
    subtitle: 'Decompress and transition into your evening',
    duration: '10 min',
    icon: '🌅',
    color: '#f59e0b',
  },
];
