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

import { AuthedPathRoute } from "../route.ts";
import type { Response } from "express";
import * as permission from "../../Util/Middleware/permissions.ts";
import { variables } from "../../Util/Middleware/variables.ts";
import { addListing } from "../../Util/Function/listings/addListing.ts";
import {
    reviewRequired,
    serverListingErrors,
    tagHandler,
    withServerInvite
} from "../../Util/Function/servers/serverListing.ts";
import { jsonError } from "../../Util/Function/web/responses.ts";
import { submittedServer } from "../../Util/Function/servers/serverRecords.ts";
import { renderPage } from "../../Util/Function/web/views.ts";

export class GetSubmitServer extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/submit", [variables, permission.auth]);
    }

    handle(req: AuthedRequest, res: Response) {
        res.locals.premidPageInfo = res.__("premid.servers.submit");

        renderPage(res, "servers/form", {
            title: res.__("common.nav.me.submitServer"),
            subtitle: res.__("common.nav.me.submitServer.subtitle")
        });
    }
}

export class PostSubmitServer extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/submit", [variables, permission.auth]);
    }

    async handle(req: AuthedRequest, res: Response) {
        res.locals.premidPageInfo = res.__("premid.servers.submit");

        const errors = await serverListingErrors(req.body, res, 2000);
        const tags = tagHandler(req, false);

        if (errors.length > 0) return jsonError(res, 400, errors);

        withServerInvite(
            req,
            res,
            async (guild) => {
                const listed = await global.db
                    .collection<delServer>("servers")
                    .findOne({ _id: guild.id });
                if (listed)
                    jsonError(res, 409, [
                        res.__("common.error.server.conflict")
                    ]);
                return !!listed;
            },
            (invite, guild) =>
                addListing(
                    req,
                    res,
                    "server",
                    submittedServer(req, invite, guild, tags, reviewRequired)
                )
        );
    }
}
