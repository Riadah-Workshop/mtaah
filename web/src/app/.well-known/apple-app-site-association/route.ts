import { env } from "@/lib/env";

export const dynamic = "force-dynamic";
/** المقابل لآيفون */
export const GET = () => Response.json({
  applinks: { details: env.apple.teamId ? [{ appIDs: [`${env.apple.teamId}.${env.apple.bundleId}`], components: [{ "/": "/listing/*" }, { "/": "/user/*" }] }] : [] },
});
