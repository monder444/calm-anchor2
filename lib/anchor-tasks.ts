export interface AnchorTask {
  id: string;
  label: string;
  description: string;
  icon: string;
  deepLink?: string;
}

export const ANCHOR_TASKS: AnchorTask[] = [
  {
    id: 'breathe',
    label: 'Breathe',
    description: 'Take 3 slow, deep breaths right now.',
    icon: '🫁',
    deepLink: '/shield',
  },
  {
    id: 'water',
    label: 'Drink Water',
    description: 'Have a full glass of water.',
    icon: '💧',
  },
  {
    id: 'stretch',
    label: 'Stretch',
    description: 'Spend 2 minutes stretching your neck and shoulders.',
    icon: '🧘',
  },
  {
    id: 'gratitude',
    label: 'Gratitude',
    description: 'Name one thing you are grateful for today.',
    icon: '🙏',
  },
  {
    id: 'move',
    label: 'Move',
    description: 'Walk around for 5 minutes — outside if possible.',
    icon: '🚶',
  },
  {
    id: 'journal',
    label: 'Journal',
    description: 'Write 3 sentences about how you are feeling.',
    icon: '📝',
  },
  {
    id: 'meditate',
    label: 'Meditate',
    description: 'Try a guided meditation session.',
    icon: '🌀',
    deepLink: '/meditations',
  },
  {
    id: 'connect',
    label: 'Connect',
    description: 'Send a kind message to someone you care about.',
    icon: '💬',
  },
];
