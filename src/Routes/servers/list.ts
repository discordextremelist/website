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

import type { Request, Response } from "express";
import { PathRoute } from "../route.ts";
import { serverCache } from "../../Util/Services/cache/caches.ts";
import { variables } from "../../Util/Middleware/variables.ts";
import { paginate } from "../../Util/Function/common/array.ts";
import { renderPage } from "../../Util/Function/web/views.ts";

/** The server list. */
export class GetServers extends PathRoute<"get"> {
    constructor() {
        super("get", "/", [variables]);
    }

    async handle(req: Request, res: Response) {
        res.locals.premidPageInfo = res.__("premid.servers");

        const { shown, pagination } = paginate(req, await serverCache.getAll());
        const servers = shown.filter(
            ({ status }) => status && !status.reviewRequired
        );

        renderPage(res, "servers/list", {
            title: res.__("common.servers.discord"),
            subtitle: res.__("common.servers.subtitle"),
            servers,
            ...pagination
        });
    }
}
