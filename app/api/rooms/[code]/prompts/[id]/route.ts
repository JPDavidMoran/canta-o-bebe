import { editOwnPrompt, removeOwnPrompt } from "@/lib/controllers/guestController";
import { withHandler } from "@/lib/http/withHandler";

export const PATCH = withHandler(editOwnPrompt);
export const DELETE = withHandler(removeOwnPrompt);
