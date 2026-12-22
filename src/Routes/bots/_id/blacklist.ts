import { AuthedPathRoute } from "../../route.ts";
import { admin, auth } from "../../../Util/Middleware/permissions.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import e from "express";
import { blacklistUpdate } from "../../../Util/Services/access/blacklist.ts";
import { botCache } from "../../../Util/Services/cache/caches.ts";
import { findBot } from "../../../Util/Function/bots/findBot.ts";
import { renderStatus } from "../../../Util/Function/web/responses.ts";
import { recordAudit } from "../../../Util/Function/staff/recordAudit.ts";

export class BlacklistBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/blacklist", [variables, auth, admin]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        let bot = await findBot(req.params.id);
        if (!bot) {
            return renderStatus(req, res, 404, res.__("common.error.bot.404"));
        }
        let old_val = bot.status.blacklist ?? false;
        let blacklisted = !old_val;
        await recordAudit({
            type: blacklisted ? "BOT_BLACKLIST_ADD" : "BOT_BLACKLIST_REMOVE",
            executor: req.user.id,
            target: req.params.id,
            reason: req.body.reason,
            details: {
                old: old_val,
                new: blacklisted
            }
        });
        await blacklistUpdate(req.params.id, blacklisted);
        await botCache.update(req.params.id);
        return res.redirect(`/bots/${req.params.id}`);
    }
}
