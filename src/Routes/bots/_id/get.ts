import { PathRoute } from "../../route.ts";
import e from "express";
import { variables } from "../../../Util/Middleware/variables.ts";
import { botCache, userCache } from "../../../Util/Services/cache/caches.ts";
import * as discord from "../../../Util/Services/discord/index.ts";

import { PresenceUpdateStatus, UserFlags } from "discord.js";
import { isURL, parseScopes } from "../../../Util/Function/listings/listing.ts";
import { renderStatus } from "../../../Util/Function/web/responses.ts";
import { sanitizeBotHtml } from "../../../Util/Function/web/sanitize.ts";
import { renderLongDescription } from "../../../Util/Function/web/markdown.ts";
import { renderPage } from "../../../Util/Function/web/views.ts";

export class GetBot extends PathRoute<"get"> {
    constructor() {
        super("get", "/:id", [variables]);
    }

    async handle(req: e.Request, res: e.Response, next: e.NextFunction) {
        const bot =
            (await botCache.find(req.params.id)) ??
            (await global.db
                .collection<delBot>("bots")
                .findOne({ vanityUrl: req.params.id }));
        if (!bot) return renderStatus(res, 404, res.__("common.error.bot.404"));

        if (
            bot.status.archived &&
            req.user?.id !== bot.owner.id &&
            !req.user?.db.rank.mod
        )
            return renderStatus(res, 403, res.__("common.error.bot.archived"));

        res.locals.premidPageInfo = res.__("premid.bots.view", bot.name);

        const botOwner = await userCache.find(bot.owner.id);

        let botStatus = await discord.getStatus(bot._id);

        const dirty = renderLongDescription(bot.longDesc);

        const clean = sanitizeBotHtml(dirty);

        const editors = (
            await Promise.all(bot.editors.map((id) => userCache.get(id)))
        ).filter((user) => !!user);

        renderPage(res, "bots/view", {
            title: `${bot.name} | ${res.__("common.bots.discord")}`,
            subtitle: bot.shortDesc,
            bot,
            showStatus:
                botStatus !== PresenceUpdateStatus.Offline ||
                ((!bot.scopes || bot.scopes.bot) &&
                    (!("userFlags" in bot) ||
                        !(bot.userFlags && UserFlags.BotHTTPInteractions))),
            longDesc: clean,
            botOwner,
            botStatus,
            editors,
            votes: bot.votes.positive.length - bot.votes.negative.length,
            privacyIsURL: isURL(bot.links.privacyPolicy),
            scopes: parseScopes(bot.scopes)
        });
    }
}
