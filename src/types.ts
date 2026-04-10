export type SkillCategory = 'coding' | 'design' | 'communication' | 'business';
export type Tier = 'Bronze' | 'Silver' | 'Gold' | 'Elite';

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  avatar: {
    type: 'warrior' | 'mage' | 'rogue' | 'engineer';
    color: string;
  };
  xp: number;
  tier: Tier;
  skills: Record<SkillCategory, number>;
  inventory: string[];
}

export interface Quest {
  id: string;
  title: string;
  description: string;
  category: SkillCategory;
  difficulty: 'Beginner' | 'Intermediate' | 'Pro';
  xpReward: number;
  task: string;
}

export interface Submission {
  id: string;
  questId: string;
  userId: string;
  content: string;
  status: 'pending' | 'evaluated';
  feedback?: string;
  score?: number;
  timestamp: any;
}

export interface Battle {
  id: string;
  participants: string[];
  questId: string;
  status: 'waiting' | 'active' | 'completed';
  scores: Record<string, number>;
  winner?: string;
  startTime?: any;
}
