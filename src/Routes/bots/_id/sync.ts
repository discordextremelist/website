import { AuthedPathRoute } from "../../route.ts";
import type { APIApplicationCommand } from "discord.js";
import * as e from "express";
import { variables } from "../../../Util/Middleware/variables.ts";
import { auth } from "../../../Util/Middleware/permissions.ts";
import { botExists } from "../../../Util/Middleware/checks.ts";
import { jsonError } from "../../../Util/Function/web/responses.ts";
import {
    fetchSlashCommands,
    fetchUserFlags,
    withPublicApp
} from "../../../Util/Function/bots/botListing.ts";
import {
    botIcon,
    syncedBotFields
} from "../../../Util/Function/bots/botRecords.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";

export class SyncBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/sync", [variables, auth, botExists]);
    }

    async handle(
        req: AuthedRequest,
        res: e.Response,
        next: e.NextFunction
    ): Promise<void> {
        const bot = req.attached.bot!;
        const commands: APIApplicationCommand[] = await fetchSlashCommands(
            req.user.db,
            bot.scopes?.slashCommands,
            bot._id,
            bot.commands || [],
            // The body sync has always sent: errors holds one list of one message.
            (message) => jsonError(res, 500, [[message]])
        );
        if (res.headersSent) return;

        const userFlags = await fetchUserFlags(bot.scopes?.bot, bot._id);

        withPublicApp(res, bot.clientID || req.params.id, async (app) => {
            const fields = syncedBotFields(app, commands);

            await updateRecord(
                req,
                "bot",
                req.params.id,
                { ...fields, userFlags },
                {
                    type: "SYNC_BOT",
                    details: {
                        old: {
                            name: bot.name,
                            icon: botIcon(bot),
                            commands: bot.commands
                        } satisfies Partial<delBot>,
                        new: fields
                    }
                }
            );

            res.redirect(`/bots/${bot._id}`);
        });
    }
}
