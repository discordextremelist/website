import { AuthedPathRoute } from "../../route.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import * as permission from "../../../Util/Middleware/permissions.ts";
import e from "express";
import settings from "../../../../settings.json" with { type: "json" };
import * as discord from "../../../Util/Services/discord/index.ts";
import { refuseIf } from "../../../Util/Function/web/responses.ts";
import { postedReason } from "../../../Util/Function/staff/audit.ts";
import { botExists } from "../../../Util/Middleware/checks.ts";
import { logListingEvent } from "../../../Util/Function/listings/websiteLog.ts";
import {
    announceStaffAction,
    reasonMissing,
    renderStaffForm
} from "../../../Util/Function/staff/staffActions.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";
import { messageListingOwner } from "../../../Util/Function/listings/ownerMessage.ts";

/** Log a failed Discord change, and tell the moderators what `failed`. */
const reportFailure = (failed: string) => async (e: unknown) => {
    console.error(e);
    await discord.channels.alerts.send(
        `${settings.emoji.error} Failed ${failed}`
    );
};

/**
 * Give the member `id` a role, if they're in the DEL servers. The change isn't
 * waited for; the moderators are told if it fails.
 */
async function giveRole(
    id: string,
    roleId: string,
    roleName: string,
    reason: string,
    occasion: string
) {
    const member = await discord.getMember(id);
    member?.roles
        .add(roleId, reason)
        .catch(
            reportFailure(
                `giving <@${id}> \`${id}\` the role **${roleName}** upon ${occasion}.`
            )
        );
}

export class ApproveBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/approve", [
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
                bot.status.approved === true,
                req,
                res,
                "common.error.bot.alreadyApproved"
            )
        )
            return;

        await updateRecord(
            req,
            "bot",
            req.params.id,
            { "status.approved": true, "date.approved": Date.now() },
            { type: "APPROVE_BOT" },
            {
                staffAction: "approved",
                beforeAudit: async () => {
                    await logListingEvent(req, "bot", "approved", bot).catch(
                        (e) => {
                            console.error(e);
                        }
                    );

                    await messageListingOwner(
                        bot.owner.id,
                        "bot",
                        "approved",
                        bot,
                        {
                            note:
                                !bot.scopes || bot.scopes.bot
                                    ? "\n\nYour bot will be added to our server within the next 24 hours."
                                    : ""
                        }
                    );

                    await giveRole(
                        bot.owner.id,
                        settings.roles.developer,
                        "Bot Developer",
                        "User's bot was just approved.",
                        "one of their bots being approved"
                    );
                    await giveRole(
                        bot._id,
                        settings.roles.bot,
                        "Bot",
                        "Bot was approved on the website.",
                        "being approved on the website"
                    );

                    const botStaffServer = await discord.getTestingGuildMember(
                        bot._id
                    );
                    botStaffServer
                        ?.kick("Bot was approved on the website.")
                        .catch(
                            reportFailure(
                                `kicking <@${bot._id}> \`${bot._id}\` from the Testing Server on approval.`
                            )
                        );
                }
            }
        );

        res.redirect(`/bots/${req.params.id}`);
    }
}

export class GivePremiumBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/give-premium", [
            variables,
            permission.auth,
            botExists,
            permission.assistant
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        const bot = req.attached.bot!;

        if (
            refuseIf(
                bot.status.premium === true,
                req,
                res,
                "common.error.bot.alreadyPremium"
            )
        )
            return;

        await giveRole(
            bot._id,
            settings.roles.premiumBot,
            "Premium Bot",
            "Bot was given premium on the website.",
            "being given premium on the website"
        );

        await updateRecord(
            req,
            "bot",
            req.params.id,
            { "status.premium": true },
            { type: "PREMIUM_BOT_GIVE" },
            {
                beforeAudit: () =>
                    global.db
                        .collection("users")
                        .updateOne(
                            { _id: bot.owner.id },
                            { $set: { "status.premium": true } }
                        )
            }
        );

        res.redirect(`/bots/${req.params.id}`);
    }
}

export class TakePremiumBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/take-premium", [
            variables,
            permission.auth,
            botExists,
            permission.assistant
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        const bot = req.attached.bot!;

        if (
            refuseIf(
                bot.status.premium === false,
                req,
                res,
                "common.error.noPremiumTake"
            )
        )
            return;

        await updateRecord(
            req,
            "bot",
            req.params.id,
            { "status.premium": false },
            { type: "PREMIUM_BOT_TAKE" }
        );

        res.redirect(`/bots/${req.params.id}`);
    }
}

export class GetUnapproveBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/unapprove", [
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
                !bot.status.approved,
                req,
                res,
                "common.error.bot.alreadyNotApproved"
            )
        )
            return;

        renderStaffForm(req, res, "bot", "unapprove", "minus", bot);
    }
}

export class PostUnapproveBot extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/:id/unapprove", [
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
                !bot.status.approved,
                req,
                res,
                "common.error.bot.inQueue"
            ) ||
            reasonMissing(req, res)
        )
            return;

        await updateRecord(
            req,
            "bot",
            req.params.id,
            {
                vanityUrl: "",
                "status.approved": false,
                "date.approved": null
            },
            {
                type: "UNAPPROVE_BOT",
                ...postedReason(req, "bot")
            },
            { staffAction: "unapprove" }
        );

        await announceStaffAction(req, "bot", "unapproved", bot, () =>
            discord.kickFromMain(req.params.id, "Bot has been unapproved.")
        );

        res.redirect(`/bots/${bot._id}`);
    }
}
