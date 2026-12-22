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

import { PathRoute } from "../../route.ts";
import type { Request, Response } from "express";

import settings from "../../../../settings.json" with { type: "json" };

import { userCache, serverCache } from "../../../Util/Services/cache/caches.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import { renderStatus } from "../../../Util/Function/web/responses.ts";
import { sanitizeMinimalHtml } from "../../../Util/Function/web/sanitize.ts";
import { renderLongDescription } from "../../../Util/Function/web/markdown.ts";

export class GetServer extends PathRoute<"get"> {
    constructor() {
        super("get", "/:id", [variables]);
    }

    async handle(req: Request, res: Response) {
        res.locals.pageType = {
            server: true,
            bot: false
        };

        const server = await serverCache.find(req.params.id);
        if (!server)
            return renderStatus(
                req,
                res,
                404,
                res.__("common.error.server.404"),
                { pageType: { server: false, bot: false } }
            );

        const serverOwner = await userCache.find(server.owner.id);

        res.locals.premidPageInfo = res.__("premid.servers.view", server.name);

        res.render("templates/servers/view", {
            title: `${server.name} | ${res.__("common.servers.discord")}`,
            subtitle: server.shortDesc,
            server,
            longDesc: sanitizeMinimalHtml(
                renderLongDescription(server.longDesc)
            ),
            serverOwner,
            webUrl: settings.website.url,
            req
        });
    }
}
