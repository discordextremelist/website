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
import {
    botCache,
    serverCache,
    templateCache,
    userCache
} from "../../Util/Services/cache/caches.ts";
import { variables } from "../../Util/Middleware/variables.ts";
import { renderPage } from "../../Util/Function/web/views.ts";

export class StaffHome extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/", [variables, permission.mod]);
    }

    async handle(req: AuthedRequest, res: Response) {
        const bots = await botCache.getAll();
        const users = await userCache.getAll();
        const servers = await serverCache.getAll();
        const templates = await templateCache.getAll();

        res.locals.premidPageInfo = res.__("premid.staff.home");

        renderPage(res, "staff/home", {
            title: res.__("common.nav.me.staffPanel"),
            subtitle: res.__("common.nav.me.staffPanel.subtitle"),
            siteStats: {
                botCount: bots.length,
                serverCount: servers.length,
                userCount: users.length,
                templateCount: templates.length,
                unapprovedBots: bots.filter(
                    (b) => !b.status.approved && !b.status.archived
                ).length
            }
        });
    }
}
