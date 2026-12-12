export const PROMPT_TYPES = ["reto", "pregunta"] as const;
export type PromptType = (typeof PROMPT_TYPES)[number];

export const ROOM_STATUSES = ["lobby", "playing", "finished"] as const;
export type RoomStatus = (typeof ROOM_STATUSES)[number];

export const ROULETTE_MODES = ["sin_repetir", "con_repetir"] as const;
export type RouletteMode = (typeof ROULETTE_MODES)[number];

export const ROUND_STATUSES = ["spinning", "revealed", "voting", "result", "skipped"] as const;
export type RoundStatus = (typeof ROUND_STATUSES)[number];

export const SPIN_KINDS = ["reto", "pregunta", "aleatorio"] as const;
export type SpinKind = (typeof SPIN_KINDS)[number];

export const CHALLENGE_OUTCOMES = ["pass", "fail"] as const;
export type ChallengeOutcome = (typeof CHALLENGE_OUTCOMES)[number];

export type ChallengeResult = { outcome: ChallengeOutcome };
export type QuestionResult = { winners: string[] };
export type RoundResult = ChallengeResult | QuestionResult;

export interface Room {
  id: string;
  code: string;
  status: RoomStatus;
  roulette_mode: RouletteMode;
  cycle: number;
  vote_seconds: number;
  current_round_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Player {
  id: string;
  room_id: string;
  name: string;
  active: boolean;
  picked_in_cycle: boolean;
  songs: number;
  shots: number;
  challenges_done: number;
  created_at: string;
}

export interface Prompt {
  id: string;
  room_id: string;
  type: PromptType;
  text: string;
  author_id: string | null;
  used: boolean;
  created_at: string;
}

export interface Round {
  id: string;
  room_id: string;
  type: PromptType;
  prompt_id: string | null;
  target_player_id: string | null;
  status: RoundStatus;
  result: RoundResult | null;
  reveal_at: string | null;
  closes_at: string | null;
  created_at: string;
}

export interface Vote {
  id: string;
  round_id: string;
  room_id: string;
  voter_id: string;
  voted_player_id: string | null;
  passed: boolean | null;
  created_at: string;
}

export interface StatDelta {
  playerId: string;
  songs: number;
  shots: number;
  challenges_done: number;
}

export type Rng = () => number;

export function isChallengeResult(result: RoundResult): result is ChallengeResult {
  return "outcome" in result;
}

export function isOpenRound(round: Pick<Round, "status">): boolean {
  return round.status !== "result" && round.status !== "skipped";
}
