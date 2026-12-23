import { PathRoute } from "../../route.ts";
import e from "express";
import { variables } from "../../../Util/Middleware/variables.ts";
import { botCache, userCache } from "../../../Util/Services/cache/caches.ts";
import * as discord from "../../../Util/Services/discord/index.ts";
import sanitizeHtml from "sanitize-html";

import settings from "../../../../settings.json" with { type: "json" };
import { PresenceUpdateStatus, UserFlags } from "discord.js";
import { isURL, parseScopes } from "../../../Util/Function/listings/listing.ts";
import { renderStatus } from "../../../Util/Function/web/responses.ts";
import * as functions from "../../../Util/Function/web/viewHelpers.ts";
import { SERVER_IDS } from "../../../Util/Function/web/viewHelpers.ts";
import { sanitizeBotHtml } from "../../../Util/Function/web/sanitize.ts";
import { renderLongDescription } from "../../../Util/Function/web/markdown.ts";

export class GetBot extends PathRoute<"get"> {
    constructor() {
        super("get", "/:id", [variables]);
    }

    async handle(req: e.Request, res: e.Response, next: e.NextFunction) {
        res.locals.pageType = {
            server: false,
            bot: true,
            template: false
        };

        const bot =
            (await botCache.find(req.params.id)) ??
            (await global.db
                .collection<delBot>("bots")
                .findOne({ vanityUrl: req.params.id }));
        if (!bot)
            return renderStatus(req, res, 404, res.__("common.error.bot.404"), {
                pageType: { server: false, bot: false }
            });

        if (
            bot.status.archived &&
            req.user?.id !== bot.owner.id &&
            !req.user?.db.rank.mod
        )
            return renderStatus(
                req,
                res,
                403,
                res.__("common.error.bot.archived"),
                { pageType: { server: false, bot: false } }
            );

        res.locals.premidPageInfo = res.__("premid.bots.view", bot.name);

        const botOwner = await userCache.find(bot.owner.id);

        let botStatus = await discord.getStatus(bot._id);

        const dirty = renderLongDescription(bot.longDesc);

        const clean = sanitizeBotHtml(dirty);

        function sen(name: string) {
            return sanitizeHtml(name, {
                allowedTags: [],
                allowedAttributes: {},
                allowVulnerableTags: false
            });
        }

        let editors = "";
        let looped = 0;
        let editorsLength = bot.editors.length;

        for (const editor of bot.editors) {
            const user = await userCache.get(editor);
            looped += 1;

            if (user) {
                editors += `<a class="has-text-inherit" href="${
                    settings.website.url
                }${res.locals.linkPrefix}/users/${user._id}">${
                    sen(user.fullUsername) || "Unknown#0000"
                }</a>`;
                if (editorsLength !== looped) editors += ",&nbsp;";
            } else {
                if (editorsLength === looped)
                    editors = editors.substring(0, editors.length - 2);
            }
        }

        res.render("templates/bots/view", {
            title: `${bot.name} | ${res.__("common.bots.discord")}`,
            subtitle: bot.shortDesc,
            bot: bot,
            showStatus:
                botStatus !== PresenceUpdateStatus.Offline ||
                ((!bot.scopes || bot.scopes.bot) &&
                    (!("userFlags" in bot) ||
                        !(bot.userFlags && UserFlags.BotHTTPInteractions))),
            longDesc: clean,
            botOwner: botOwner,
            botStatus: botStatus,
            ...SERVER_IDS,
            webUrl: settings.website.url,
            req: req,
            editors,
            votes: bot.votes.positive.length - bot.votes.negative.length,
            functions,
            privacyIsURL: isURL(bot.links.privacyPolicy),
            scopes: parseScopes(bot.scopes)
        });
    }
}
