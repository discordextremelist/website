import { AuthedPathRoute } from "../../route.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import * as permission from "../../../Util/Middleware/permissions.ts";
import e from "express";
import { refuseIf } from "../../../Util/Function/web/responses.ts";
import { botExists } from "../../../Util/Middleware/checks.ts";
import { postedReason } from "../../../Util/Function/staff/audit.ts";
import { logListingEvent } from "../../../Util/Function/listings/websiteLog.ts";
import {
    announceStaffAction,
    reasonMissing,
    renderStaffForm
} from "../../../Util/Function/staff/staffActions.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";
import { messageListingOwner } from "../../../Util/Function/listings/ownerMessage.ts";

/** Bots still in the queue can't be hidden. */
const inQueue = (req: AuthedRequest, res: e.Response) =>
    refuseIf(
        req.attached.bot!.status.approved === false,
        req,
        res,
        "common.error.bot.inQueueHide"
    );

/** The owner hiding their bot, or showing it again. */
async function setHidden(req: AuthedRequest, res: e.Response, hidden: boolean) {
    const bot = req.attached.bot!;

    await logListingEvent(req, "bot", hidden ? "hidden" : "unhidden", bot);

    await updateRecord(
        req,
        "bot",
        req.params.id,
        { "status.hidden": hidden },
        { type: hidden ? "HIDE_BOT" : "UNHIDE_BOT" }
    );

    res.redirect(`/bots/${bot._id}`);
}

export class HideBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/hide", [
            variables,
            permission.auth,
            botExists,
            permission.ownerOnly("bot", "common.error.bot.perms.notOwner")
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        if (inQueue(req, res)) return;

        await setHidden(req, res, true);
    }
}

export class UnhideBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/unhide", [
            variables,
            permission.auth,
            botExists,
            permission.ownerOnly("bot", "common.error.bot.perms.notOwner")
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        await setHidden(req, res, false);
    }
}

export class GetModHideBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/modhide", [
            variables,
            permission.auth,
            botExists,
            permission.mod
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        if (inQueue(req, res)) return;

        renderStaffForm(
            req,
            res,
            "bot",
            "hide",
            "eye-slash",
            req.attached.bot!
        );
    }
}

export class PostModHideBot extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/:id/modhide", [
            variables,
            permission.auth,
            botExists,
            permission.mod
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        const bot = req.attached.bot!;

        if (inQueue(req, res) || reasonMissing(req, res)) return;

        await updateRecord(
            req,
            "bot",
            req.params.id,
            { "status.modHidden": true },
            {
                type: "MOD_HIDE_BOT",
                ...postedReason(req, "bot")
            },
            { staffAction: "modHidden" }
        );

        await announceStaffAction(req, "bot", "hidden", bot);

        res.redirect(`/bots/${bot._id}`);
    }
}

export class GetModUnhideBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/modunhide", [
            variables,
            permission.auth,
            botExists,
            permission.mod
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        const bot = req.attached.bot!;

        if (
            refuseIf(
                !bot.status.modHidden,
                req,
                res,
                "common.error.bot.notHidden"
            )
        )
            return;

        await updateRecord(
            req,
            "bot",
            req.params.id,
            { "status.modHidden": false },
            { type: "MOD_UNHIDE_BOT" },
            {
                staffAction: "other",
                beforeAudit: async () => {
                    logListingEvent(req, "bot", "unhidden", bot).catch((e) => {
                        console.error(e);
                    });

                    await messageListingOwner(
                        bot.owner.id,
                        "bot",
                        "unhidden",
                        bot
                    );
                }
            }
        );

        res.redirect(`/bots/${req.params.id}`);
    }
}
