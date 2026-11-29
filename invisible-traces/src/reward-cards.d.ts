export type RewardSound = 'whoosh' | 'reveal' | 'epic' | 'slot' | 'complete';
export interface RewardCard { id: string; title: string; stage: string; art: string; thumb?: string; rarity?: number; bonus?: boolean }
export interface RewardCardsConfig {
  setName: string;
  /** Album heading; defaults to setName. */
  albumTitle?: string;
  /** Picture shown at the end of the slot row (opens the album). */
  albumIcon?: string;
  /** Pictures exposed to CSS as --rc-art-<name>. */
  art?: Record<string, string>;
  /** Particle pictures; when set, bursts are fewer, shorter and stay near their origin. */
  sprites?: string[];
  cards: RewardCard[];
  theme: { accent: string; accent2: string; glow: string; ink?: string; back?: string };
  particles: string[];
  colors: string[];
  emblem?: string;
  sound?: (name: RewardSound) => void;
  inertRoot?: () => HTMLElement | null;
}
export interface RewardCards {
  slotsHtml(owned: readonly boolean[]): string;
  syncSlots(owned: readonly boolean[], popIndex?: number): void;
  reveal(index: number, origin: { x: number; y: number } | undefined, ownedAfter: readonly boolean[]): Promise<void>;
  openAlbum(): void;
  isBusy(): boolean;
}
export function createRewardCards(config: RewardCardsConfig): RewardCards;
