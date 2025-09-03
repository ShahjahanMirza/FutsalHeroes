export interface Badge {
  id: string;
  name: string;
  description: string;
  category: 'scoring' | 'assist' | 'goalkeeper' | 'teamwork' | 'special';
  tier: 'common' | 'rare' | 'epic' | 'legendary';
  icon: string;
  requirement: string;
  progress?: number;
  maxProgress?: number;
  earned: boolean;
  earnedDate?: string;
}

export const futsalBadges: Badge[] = [
  // SCORING BADGES
  {
    id: 'first_goal',
    name: 'First Goal',
    description: 'Score your very first goal in FutHeroes',
    category: 'scoring',
    tier: 'common',
    icon: 'football-outline',
    requirement: 'Score 1 goal',
    progress: 1,
    maxProgress: 1,
    earned: true,
    earnedDate: '2024-01-15'
  },
  {
    id: 'goal_machine',
    name: 'Goal Machine',
    description: 'Score 10 goals across all matches',
    category: 'scoring',
    tier: 'common',
    icon: 'football',
    requirement: 'Score 10 goals',
    progress: 10,
    maxProgress: 10,
    earned: true,
    earnedDate: '2024-01-20'
  },
  {
    id: 'hat_trick_hero',
    name: 'Hat Trick Hero',
    description: 'Score 3 goals in a single match',
    category: 'scoring',
    tier: 'rare',
    icon: 'trophy',
    requirement: 'Score 3 goals in one match',
    progress: 1,
    maxProgress: 1,
    earned: true,
    earnedDate: '2024-01-25'
  },
  {
    id: 'sharpshooter',
    name: 'Sharpshooter',
    description: 'Score 50 goals with 70%+ accuracy',
    category: 'scoring',
    tier: 'epic',
    icon: 'eye',
    requirement: 'Score 50 goals with high accuracy',
    progress: 42,
    maxProgress: 50,
    earned: false
  },
  {
    id: 'legendary_striker',
    name: 'Legendary Striker',
    description: 'Score 100 goals and maintain 80%+ win rate',
    category: 'scoring',
    tier: 'legendary',
    icon: 'flame',
    requirement: 'Score 100 goals with 80%+ win rate',
    progress: 42,
    maxProgress: 100,
    earned: false
  },

  // ASSIST BADGES
  {
    id: 'team_player',
    name: 'Team Player',
    description: 'Get your first assist',
    category: 'assist',
    tier: 'common',
    icon: 'hand-left-outline',
    requirement: 'Get 1 assist',
    progress: 1,
    maxProgress: 1,
    earned: true,
    earnedDate: '2024-01-16'
  },
  {
    id: 'playmaker',
    name: 'Playmaker',
    description: 'Get 15 assists across all matches',
    category: 'assist',
    tier: 'rare',
    icon: 'hand-left',
    requirement: 'Get 15 assists',
    progress: 18,
    maxProgress: 15,
    earned: true,
    earnedDate: '2024-02-01'
  },
  {
    id: 'assist_master',
    name: 'Assist Master',
    description: 'Get 5 assists in a single match',
    category: 'assist',
    tier: 'epic',
    icon: 'star',
    requirement: 'Get 5 assists in one match',
    progress: 3,
    maxProgress: 5,
    earned: false
  },
  {
    id: 'legendary_playmaker',
    name: 'Legendary Playmaker',
    description: 'Get 50 assists with 2+ assists per match average',
    category: 'assist',
    tier: 'legendary',
    icon: 'diamond',
    requirement: 'Get 50 assists with high average',
    progress: 18,
    maxProgress: 50,
    earned: false
  },

  // GOALKEEPER BADGES
  {
    id: 'first_save',
    name: 'First Save',
    description: 'Make your first save as goalkeeper',
    category: 'goalkeeper',
    tier: 'common',
    icon: 'shield-outline',
    requirement: 'Make 1 save',
    progress: 1,
    maxProgress: 1,
    earned: true,
    earnedDate: '2024-01-18'
  },
  {
    id: 'clean_sheet',
    name: 'Clean Sheet',
    description: 'Keep a clean sheet for a full match',
    category: 'goalkeeper',
    tier: 'rare',
    icon: 'shield',
    requirement: 'Complete match without conceding',
    progress: 0,
    maxProgress: 1,
    earned: false
  },
  {
    id: 'wall',
    name: 'The Wall',
    description: 'Make 10 saves in a single match',
    category: 'goalkeeper',
    tier: 'epic',
    icon: 'shield-checkmark',
    requirement: 'Make 10 saves in one match',
    progress: 7,
    maxProgress: 10,
    earned: false
  },
  {
    id: 'legendary_keeper',
    name: 'Legendary Keeper',
    description: 'Achieve 5 clean sheets with 90%+ save rate',
    category: 'goalkeeper',
    tier: 'legendary',
    icon: 'trophy',
    requirement: '5 clean sheets with 90%+ saves',
    progress: 0,
    maxProgress: 5,
    earned: false
  },

  // TEAMWORK BADGES
  {
    id: 'team_debut',
    name: 'Team Debut',
    description: 'Join your first team',
    category: 'teamwork',
    tier: 'common',
    icon: 'people-outline',
    requirement: 'Join a team',
    progress: 1,
    maxProgress: 1,
    earned: true,
    earnedDate: '2024-01-14'
  },
  {
    id: 'team_captain',
    name: 'Team Captain',
    description: 'Become captain of a team',
    category: 'teamwork',
    tier: 'rare',
    icon: 'ribbon',
    requirement: 'Become team captain',
    progress: 1,
    maxProgress: 1,
    earned: true,
    earnedDate: '2024-01-22'
  },
  {
    id: 'championship_winner',
    name: 'Championship Winner',
    description: 'Win 10 matches with your team',
    category: 'teamwork',
    tier: 'epic',
    icon: 'medal',
    requirement: 'Win 10 team matches',
    progress: 16,
    maxProgress: 10,
    earned: true,
    earnedDate: '2024-02-05'
  },
  {
    id: 'legendary_leader',
    name: 'Legendary Leader',
    description: 'Lead 3 different teams to victory',
    category: 'teamwork',
    tier: 'legendary',
    icon: 'crown',
    requirement: 'Lead 3 teams to victory',
    progress: 1,
    maxProgress: 3,
    earned: false
  },

  // SPECIAL BADGES
  {
    id: 'early_bird',
    name: 'Early Bird',
    description: 'One of the first 1000 players to join FutHeroes',
    category: 'special',
    tier: 'rare',
    icon: 'time',
    requirement: 'Join in the first 1000 players',
    progress: 1,
    maxProgress: 1,
    earned: true,
    earnedDate: '2024-01-10'
  },
  {
    id: 'social_butterfly',
    name: 'Social Butterfly',
    description: 'Share your stats 10 times',
    category: 'special',
    tier: 'common',
    icon: 'share',
    requirement: 'Share stats 10 times',
    progress: 3,
    maxProgress: 10,
    earned: false
  },
  {
    id: 'perfectionist',
    name: 'Perfectionist',
    description: 'Win 5 matches in a row without conceding',
    category: 'special',
    tier: 'epic',
    icon: 'checkmark-circle',
    requirement: '5 consecutive wins, no goals conceded',
    progress: 2,
    maxProgress: 5,
    earned: false
  },
  {
    id: 'futsal_legend',
    name: 'Futsal Legend',
    description: 'Achieve legendary status in all categories',
    category: 'special',
    tier: 'legendary',
    icon: 'infinite',
    requirement: 'Earn all legendary badges',
    progress: 0,
    maxProgress: 4,
    earned: false
  },

  // Additional badges for variety
  {
    id: 'comeback_king',
    name: 'Comeback King',
    description: 'Win a match after being 2 goals down',
    category: 'special',
    tier: 'epic',
    icon: 'arrow-up-circle',
    requirement: 'Win after being 2+ goals behind',
    progress: 0,
    maxProgress: 1,
    earned: false
  },
  {
    id: 'speed_demon',
    name: 'Speed Demon',
    description: 'Score within the first 30 seconds of a match',
    category: 'scoring',
    tier: 'rare',
    icon: 'flash',
    requirement: 'Score in first 30 seconds',
    progress: 0,
    maxProgress: 1,
    earned: false
  },
  {
    id: 'iron_man',
    name: 'Iron Man',
    description: 'Play 50 matches without missing one',
    category: 'special',
    tier: 'epic',
    icon: 'fitness',
    requirement: 'Play 50 consecutive matches',
    progress: 24,
    maxProgress: 50,
    earned: false
  }
];

export const getBadgesByCategory = (category: string) => {
  if (category === 'all') return futsalBadges;
  return futsalBadges.filter(badge => badge.category === category);
};

export const getEarnedBadges = () => {
  return futsalBadges.filter(badge => badge.earned);
};

export const getBadgesByTier = (tier: string) => {
  return futsalBadges.filter(badge => badge.tier === tier);
};