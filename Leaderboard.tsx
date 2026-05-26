export interface Choice {
  id: string;
  scenario?: string; // Scenario description context
  text: string;
  reaction: string;
  creatorMood: string;
  points: number;
  isGameOver?: boolean;
  isFastSpeed?: boolean;
  fastSpeedTargetEventId?: string; // Target event ID to fast unlock to
  isUniversePortal?: boolean; // Whether selecting this is a portal to an independent parallel timeline
  portalTimelineId?: string; // Generated parallel universe ID
  portalTimelineName?: string; // Custom name of the parallel universe
}

export interface StickyNote {
  id: string;
  author: '失效率' | '五指琴';
  content: string;
  timestamp: string;
  color: string; // Tailwind class background
  image?: string; // Optional image attachment base64
}

export interface TimelineEvent {
  id: string;
  date: string; // YYYY-MM-DD
  title: string;
  mainStory: string;
  image?: string; // Base64 or preset identifier
  branches: Choice[];
  branches_by_shixiaolv?: Choice[]; // branches edited by '失效率' (and played by '五指琴')
  branches_by_wuzhiqin?: Choice[]; // branches edited by '五指琴' (and played by '失效率')
  stickyNotes: StickyNote[];
  timelineId?: string; // Associated parallel universe/timeline ID (defaults to undefined/"main")
}

export interface TimelineUniverse {
  id: string;
  name: string;
  parentEventId?: string;
  parentChoiceId?: string;
  parentTimelineId?: string;
  creatorPerspective?: '失效率' | '五指琴' | null;
  createdAt: string;
  isUnlocked: boolean;
}

export type Perspective = '失效率' | '五指琴' | null;
export type GameMode = 'if' | 'us';

export interface LeaderboardStats {
  shixiaolvScore: number;
  wuzhiqinScore: number;
  shixiaolvExploredCount: number;
  wuzhiqinExploredCount: number;
  shixiaolvExploredPct?: number;
  wuzhiqinExploredPct?: number;
}

export interface IFUSUser {
  id: string; // generated, e.g. "IFUS-7B9C"
  username: string; // e.g. "A"
  password?: string;
  perspective: '失效率' | '五指琴' | null;
  coupleId: string | null;
}

export interface IFUSCouple {
  id: string; // generated, e.g. "COUPLE-9293"
  partner1Id: string; // e.g. 'IFUS-7B9C'
  partner2Id: string;
  partner1Perspective: '失效率' | '五指琴';
  partner2Perspective: '失效率' | '五指琴';
  status: 'pending' | 'active';
}


