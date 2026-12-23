/*
Discord Extreme List - Discord's unbiased list.

Copyright (C) 2020-2025 Carolina Mitchell, John Burke, Advaith Jagathesan

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as published
by the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

import { AuthedPathRoute } from "../../route.ts";
import type { Response } from "express";
import * as permission from "../../../Util/Middleware/permissions.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import { serverExists } from "../../../Util/Middleware/checks.ts";
import { postedReason } from "../../../Util/Function/staff/audit.ts";
import {
    announceStaffAction,
    reasonMissing,
    renderStaffForm
} from "../../../Util/Function/staff/staffActions.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";
import { notInReview } from "../../../Util/Function/servers/serverListing.ts";

export class GetDeclineServer extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/decline", [
            variables,
            permission.auth,
            permission.mod,
            serverExists
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        const server = req.attached.server!;

        // Before the check, so the error page has it too.
        res.locals.premidPageInfo = res.__(
            "premid.servers.decline",
            server.name
        );

        if (notInReview(req, res)) return;

        renderStaffForm(req, res, "server", "decline", "minus", server);
    }
}

export class PostDeclineServer extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/:id/decline", [
            variables,
            permission.auth,
            permission.mod,
            serverExists
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        const server = req.attached.server!;

        if (notInReview(req, res) || reasonMissing(req, res)) return;

        await updateRecord(
            req,
            "server",
            req.params.id,
            {
                tags: [...new Set(server.tags)].filter((tag) => tag !== "LGBT"),
                "status.reviewRequired": false
            },
            { type: "DECLINE_SERVER", ...postedReason(req, "server") },
            { staffAction: "declined" }
        );

        await announceStaffAction(req, "server", "declined", server);

        res.redirect("/staff/server_queue");
    }
}
