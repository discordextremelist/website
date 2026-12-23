import { AuthedPathRoute } from "../../route.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import * as permission from "../../../Util/Middleware/permissions.ts";
import * as checks from "../../../Util/Middleware/checks.ts";
import e from "express";
import { newBotToken } from "../../../Util/Function/bots/botRecords.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";
import { renderSuccess } from "../../../Util/Function/web/responses.ts";

export class TokenReset extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/tokenreset", [
            variables,
            permission.auth,
            checks.botExists,
            permission.ownerOrAssistant(
                "bot",
                "common.error.bot.perms.tokenReset"
            )
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        await updateRecord(
            req,
            "bot",
            req.params.id,
            { token: newBotToken(req.params.id) },
            { type: "RESET_BOT_TOKEN" }
        );

        return renderSuccess(req, res, "common.success.bot.tokenReset");
    }
}
