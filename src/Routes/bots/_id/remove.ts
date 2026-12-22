import { AuthedPathRoute } from "../../route.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import { auth, mod } from "../../../Util/Middleware/permissions.ts";
import { botExists } from "../../../Util/Middleware/checks.ts";
import e from "express";
import * as discord from "../../../Util/Services/discord/index.ts";
import { refuseIf } from "../../../Util/Function/web/responses.ts";
import { postedReason } from "../../../Util/Function/staff/audit.ts";
import {
    announceStaffAction,
    reasonMissing,
    renderStaffForm
} from "../../../Util/Function/staff/staffActions.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";

/** Bots still in the queue are declined, not removed. */
const inQueue = (req: AuthedRequest, res: e.Response) =>
    refuseIf(
        req.attached.bot!.status.approved === false,
        req,
        res,
        "common.error.bot.inQueue"
    );

export class GetRemoveBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/remove", [variables, auth, botExists, mod]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        if (inQueue(req, res)) return;

        renderStaffForm(req, res, "bot", "remove", "trash", req.attached.bot!);
    }
}

export class PostRemoveBot extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/:id/remove", [variables, auth, botExists, mod]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        const bot = req.attached.bot!;

        if (inQueue(req, res) || reasonMissing(req, res)) return;

        await updateRecord(
            req,
            "bot",
            req.params.id,
            {
                vanityUrl: "",
                "status.archived": true,
                "status.approved": false
            },
            {
                type: "REMOVE_BOT",
                ...postedReason(req, "bot")
            },
            { staffAction: "remove" }
        );

        await announceStaffAction(req, "bot", "removed", bot, () =>
            discord.kickFromMain(
                req.params.id,
                "Bot has been removed from the website."
            )
        );

        res.redirect(`/bots/${bot._id}`);
    }
}
