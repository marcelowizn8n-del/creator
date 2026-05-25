export const EMOTIONS = [
  'neutral', 'happy', 'sad', 'angry', 'surprised', 'fearful',
  'disgusted', 'contemptuous', 'determined', 'thoughtful', 'confused',
  'smirking', 'laughing', 'crying', 'screaming', 'whispering',
  'seductive', 'exhausted', 'proud', 'shy',
] as const

export const ACTIONS = [
  'standing', 'walking', 'running', 'sitting', 'leaning',
  'crouching', 'jumping', 'dancing', 'fighting', 'reaching',
  'pointing', 'holding object', 'looking away', 'looking at camera',
  'turning around', 'lying down', 'kneeling', 'climbing',
  'driving', 'reading',
] as const

export type Emotion = typeof EMOTIONS[number]
export type Action = typeof ACTIONS[number]
