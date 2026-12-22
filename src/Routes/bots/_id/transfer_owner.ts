import { AuthedPathRoute } from "../../route.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import * as permission from "../../../Util/Middleware/permissions.ts";
import * as checks from "../../../Util/Middleware/checks.ts";
import e from "express";
import { renderStatus } from "../../../Util/Function/web/responses.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";

export class TransferOwner extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/:id/transfer-owner", [
            variables,
            permission.assistant,
            checks.botExists
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        const bot = req.attached.bot!;

        const newOwnerExists = await global.db
            .collection("users")
            .findOne({ _id: req.body.newOwner });

        if (!newOwnerExists)
            return renderStatus(
                req,
                res,
                422,
                res.__("common.error.bot.transferOwnership.422")
            );

        await updateRecord(
            req,
            "bot",
            req.params.id,
            { owner: { id: req.body.newOwner } },
            {
                type: "MODIFY_OWNER",
                reason: req.body.reason,
                details: { old: bot.owner.id, new: req.body.newOwner }
            }
        );

        res.redirect(`/bots/${req.params.id}`);
    }
}
