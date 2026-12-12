export const MAX_NAME_LENGTH = 20;
export const MAX_PROMPT_LENGTH = 200;
export const SPIN_DURATION_MS = 4000;
export const DEFAULT_VOTE_SECONDS = 30;
export const MIN_VOTE_SECONDS = 10;
export const MAX_VOTE_SECONDS = 180;
export const ROOM_CODE_LENGTH = 4;
/** Ambiguous letters (I, O) are left out so the code is easy to read from the TV. */
export const ROOM_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
/** Guest-submitted ideas are twice as likely to come up as the preloaded ones. */
export const GUEST_PROMPT_WEIGHT = 2;
export const PRELOADED_PROMPT_WEIGHT = 1;
export const QUESTION_PREFIX = "¿Quién es más probable que…";
