import { AuthedPathRoute } from "../../route.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import * as permission from "../../../Util/Middleware/permissions.ts";
import e from "express";
import * as discord from "../../../Util/Services/discord/index.ts";
import { refuseIf } from "../../../Util/Function/web/responses.ts";
import { postedReason } from "../../../Util/Function/staff/audit.ts";
import { botExists } from "../../../Util/Middleware/checks.ts";
import {
    announceStaffAction,
    reasonMissing,
    renderStaffForm
} from "../../../Util/Function/staff/staffActions.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";

/** Only bots in the queue can be declined. */
const notInQueue = (req: AuthedRequest, res: e.Response) =>
    refuseIf(
        req.attached.bot!.status.approved === true,
        req,
        res,
        "common.error.bot.notInQueue"
    );

export class GetDeclineBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/decline", [
            variables,
            botExists,
            permission.auth,
            permission.mod
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        const bot = req.attached.bot!;

        // Before the check, so the error page has it too.
        res.locals.premidPageInfo = res.__("premid.bots.decline", bot.name);

        if (notInQueue(req, res)) return;

        renderStaffForm(
            req,
            res,
            "bot",
            "decline",
            "times",
            bot,
            req.query.from === "queue" ? "/staff/bot_queue" : undefined
        );
    }
}

export class PostDeclineBot extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/:id/decline", [
            variables,
            permission.auth,
            botExists,
            permission.mod
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        const bot = req.attached.bot!;

        if (notInQueue(req, res) || reasonMissing(req, res)) return;

        await updateRecord(
            req,
            "bot",
            req.params.id,
            {
                vanityUrl: "",
                lastDenyReason: req.body.reason,
                "status.archived": true
            },
            {
                type: "DECLINE_BOT",
                ...postedReason(req, "bot")
            },
            { staffAction: "declined" }
        );

        await announceStaffAction(req, "bot", "declined", bot, async () =>
            discord.kick(
                await discord.getTestingGuildMember(req.params.id),
                "Bot's listing has been declined."
            )
        );

        res.redirect("/staff/bot_queue");
    }
}
