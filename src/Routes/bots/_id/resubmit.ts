import { AuthedPathRoute } from "../../route.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import * as permission from "../../../Util/Middleware/permissions.ts";
import e from "express";
import { type APIApplication, OAuth2Scopes } from "discord.js";
import * as checks from "../../../Util/Middleware/checks.ts";
import {
    jsonError,
    refuseIf,
    jsonOk
} from "../../../Util/Function/web/responses.ts";

import { logListingEvent } from "../../../Util/Function/listings/websiteLog.ts";
import {
    renderBotEditForm,
    validateBotListing,
    withPublicApp,
    formAppId
} from "../../../Util/Function/bots/botListing.ts";
import {
    botAuditAfter,
    botAuditBefore,
    resubmittedBotFields
} from "../../../Util/Function/bots/botRecords.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";

export class GetResubmitBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/resubmit", [
            variables,
            permission.auth,
            permission.scopes([OAuth2Scopes.GuildsJoin]),
            checks.botExists,
            permission.ownerOrAssistant(
                "bot",
                "common.error.bot.perms.resubmit"
            )
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        const bot = req.attached.bot!;

        if (
            refuseIf(
                bot.status.archived === false,
                req,
                res,
                "common.error.bot.notArchived"
            )
        )
            return;

        renderBotEditForm(req, res, bot, "resubmit", bot.longDesc);
    }
}

export class PostResubmitBot extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/:id/resubmit", [
            variables,
            permission.auth,
            checks.botExists,
            permission.ownerOrAssistant(
                "bot",
                "common.error.bot.perms.resubmit",
                { json: true }
            ),
            permission.member
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        const bot = req.attached.bot!;

        if (bot.status.archived === false)
            return jsonError(res, 400, [
                res.__("common.error.bot.notArchived")
            ]);

        res.locals.premidPageInfo = res.__("premid.bots.resubmit", bot.name);

        const { errors, ...form } = await validateBotListing(req, res, { bot });
        if (errors.length > 0) return jsonError(res, 400, errors);

        withPublicApp(res, formAppId(req), async (app: APIApplication) => {
            await updateRecord(
                req,
                "bot",
                req.params.id,
                resubmittedBotFields(req, app, form),
                {
                    type: "RESUBMIT_BOT",
                    details: {
                        old: botAuditBefore(req, bot, { resubmit: true }),
                        new: botAuditAfter(req, app, form, { resubmit: true })
                    }
                }
            );

            await logListingEvent(req, "bot", "resubmitted", {
                _id: app.id,
                name: app.name
            }).catch((e) => {
                console.error(e);
            });

            return jsonOk(res);
        });
    }
}
