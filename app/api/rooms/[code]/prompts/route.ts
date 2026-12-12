import { submitPrompt } from "@/lib/controllers/guestController";
import { withHandler } from "@/lib/http/withHandler";

export const POST = withHandler(submitPrompt);
