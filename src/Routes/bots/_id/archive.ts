import { AuthedPathRoute } from "../../route.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import * as permission from "../../../Util/Middleware/permissions.ts";
import e from "express";
import { botExists } from "../../../Util/Middleware/checks.ts";
import { logListingEvent } from "../../../Util/Function/listings/websiteLog.ts";
import { deleteOwnListing } from "../../../Util/Function/users/ownedListings.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";

export class ArchiveBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/archive", [
            variables,
            botExists,
            permission.auth,
            permission.ownerOnly("bot", "common.error.bot.perms.notOwner")
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        await logListingEvent(req, "bot", "archived", req.attached.bot!);

        await updateRecord(
            req,
            "bot",
            req.params.id,
            { "status.archived": true, "status.approved": false },
            { type: "ARCHIVE_BOT" }
        );

        res.redirect("/users/@me");
    }
}

export class DeleteBot extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/delete", [
            variables,
            botExists,
            permission.auth,
            permission.ownerOnly("bot", "common.error.bot.perms.notOwner")
        ]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        await deleteOwnListing(req, res, "bot", req.attached.bot!);
    }
}
