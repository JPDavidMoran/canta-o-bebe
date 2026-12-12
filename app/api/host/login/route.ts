import { login } from "@/lib/controllers/hostAuthController";
import { withHandler } from "@/lib/http/withHandler";

export const POST = withHandler(login);
