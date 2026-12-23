import { AuthedPathRoute } from "../../route.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import * as permission from "../../../Util/Middleware/permissions.ts";
import * as checks from "../../../Util/Middleware/checks.ts";
import e from "express";
import { botCache } from "../../../Util/Services/cache/caches.ts";
import settings from "../../../../settings.json" with { type: "json" };
import {
    refuseIf,
    renderStatus
} from "../../../Util/Function/web/responses.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";

export class SetVanity extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/:id/setvanity", [
            variables,
            permission.auth,
            checks.botExists,
            permission.ownerOrAssistant("bot", "common.error.bot.perms.vanity")
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        const bot = req.attached.bot!;
        const vanity: string = req.body.vanity;

        if (
            refuseIf(
                ["/", "\\", "."].some((char) => vanity.includes(char)) ||
                    // All digits is a Discord ID, which could be another bot's.
                    /^\d+$/.test(vanity) ||
                    // The list is empty in settings.example.json, so the JSON
                    // import types it never[]; real configs list strings.
                    (
                        settings.website.bannedVanityURLs as
                            | string[]
                            | undefined
                    )?.includes(vanity.toLowerCase()) === true,
                req,
                res,
                "common.error.bot.vanity.blacklisted"
            )
        )
            return;

        const bots = await botCache.getAll();
        if (bots.some((other) => other.vanityUrl === vanity))
            return renderStatus(
                req,
                res,
                409,
                res.__("common.error.bot.vanity.conflict")
            );

        if (
            refuseIf(
                vanity.split(" ").length !== 1,
                req,
                res,
                "common.error.bot.vanity.tooLong"
            ) ||
            refuseIf(
                !!bot.vanityUrl && vanity === bot.vanityUrl,
                req,
                res,
                "common.error.bot.vanity.same"
            )
        )
            return;

        await updateRecord(
            req,
            "bot",
            req.params.id,
            { vanityUrl: vanity.toLowerCase() },
            {
                type: bot.vanityUrl ? "MODIFY_VANITY" : "SET_VANITY",
                reason: req.body.reason,
                details: {
                    old: bot.vanityUrl || "Not available.",
                    new: vanity
                }
            }
        );

        res.redirect(`/bots/${req.params.id}`);
    }
}
