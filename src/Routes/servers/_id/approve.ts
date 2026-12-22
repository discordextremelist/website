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
import { logListingEvent } from "../../../Util/Function/listings/websiteLog.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";
import { messageListingOwner } from "../../../Util/Function/listings/ownerMessage.ts";
import { notInReview } from "../../../Util/Function/servers/serverListing.ts";

export class ApproveServer extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/approve", [
            variables,
            permission.auth,
            permission.mod,
            serverExists
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        const server = req.attached.server!;

        if (notInReview(req, res)) return;

        await updateRecord(
            req,
            "server",
            req.params.id,
            { "status.reviewRequired": false },
            { type: "APPROVE_SERVER", reason: req.body.reason },
            { staffAction: "approved" }
        );

        logListingEvent(req, "server", "approved", server).catch((e) => {
            console.error(e);
        });

        await messageListingOwner(
            server.owner.id,
            "server",
            "approved",
            server
        );

        res.redirect("/staff/server_queue");
    }
}
