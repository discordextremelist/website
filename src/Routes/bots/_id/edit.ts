import { AuthedPathRoute } from "../../route.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import * as permission from "../../../Util/Middleware/permissions.ts";
import e from "express";

import { type APIApplication } from "discord.js";

import { botExists } from "../../../Util/Middleware/checks.ts";
import { sanitizeBotHtml } from "../../../Util/Function/web/sanitize.ts";
import { logListingEvent } from "../../../Util/Function/listings/websiteLog.ts";
import { jsonError, jsonOk } from "../../../Util/Function/web/responses.ts";
import {
    renderBotEditForm,
    validateBotListing,
    withPublicApp,
    formAppId
} from "../../../Util/Function/bots/botListing.ts";
import {
    botAuditAfter,
    botAuditBefore,
    editedBotFields
} from "../../../Util/Function/bots/botRecords.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";

export class GetEdit extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/edit", [
            variables,
            permission.auth,
            botExists,
            permission.ownerOrAssistant("bot", "common.error.bot.perms.edit", {
                editors: true
            })
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        const bot = req.attached.bot!;

        renderBotEditForm(req, res, bot, "edit", sanitizeBotHtml(bot.longDesc));
    }
}

export class PostEdit extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/:id/edit", [
            variables,
            botExists,
            permission.auth,
            permission.ownerOrAssistant("bot", "common.error.bot.perms.edit", {
                editors: true,
                json: true
            })
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        const bot = req.attached.bot!;

        res.locals.premidPageInfo = res.__("premid.bots.edit", bot.name);

        const { errors, ...form } = await validateBotListing(req, res, {
            bot,
            inviteScopes: true
        });
        if (errors.length > 0) return jsonError(res, 400, errors);

        withPublicApp(res, formAppId(req), async (app: APIApplication) => {
            await updateRecord(
                req,
                "bot",
                req.params.id,
                editedBotFields(req, app, form),
                {
                    type: "EDIT_BOT",
                    details: {
                        old: botAuditBefore(req, bot),
                        new: botAuditAfter(req, app, form)
                    }
                }
            );

            logListingEvent(
                req,
                "bot",
                "edited",
                { _id: app.id, name: app.name },
                { linkId: req.params.id }
            ).catch((e) => {
                console.error(e);
            });

            return jsonOk(res);
        });
    }
}
