import { session } from "@/lib/controllers/hostAuthController";
import { withHandler } from "@/lib/http/withHandler";

export const dynamic = "force-dynamic";
export const GET = withHandler(session);
