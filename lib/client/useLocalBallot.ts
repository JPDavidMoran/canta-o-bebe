"use client";

import { useCallback, useState } from "react";
import { ballotKey } from "@/lib/game/roundFlow";
import type { Round } from "@/lib/game/types";

/**
 * Remembers a vote the server already accepted, until the room reload shows it: without
 * this the buttons come back for half a second and a second tap gets "Ya votaste".
 */
export function useLocalBallot(round: Round) {
  const [votedBallot, setVotedBallot] = useState<string | null>(null);
  const key = ballotKey(round);
  const markVoted = useCallback(() => setVotedBallot(key), [key]);
  return { votedHere: votedBallot === key, markVoted };
}
