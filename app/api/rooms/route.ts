import { createRoom } from "@/lib/controllers/hostGameController";
import { withHandler } from "@/lib/http/withHandler";

export const POST = withHandler(createRoom);
