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
import * as discord from "../../../Util/Services/discord/index.ts";
import * as banned from "../../../Util/Services/access/banned.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import {
    botCache,
    serverCache,
    templateCache,
    userCache
} from "../../../Util/Services/cache/caches.ts";
import { renderStatus } from "../../../Util/Function/web/responses.ts";

export class GetUser extends PathRoute<"get"> {
    constructor() {
        super("get", "/:id", [variables]);
    }

    async handle(req: Request, res: Response) {
        if (req.params.id === "@me") {
            if (!req.user) {
                if (req.session.logoutJustCont === true) {
                    req.session.logoutJust = false;
                    req.session.logoutJustCont = false;
                    return res.redirect("/");
                }

                return res.redirect("/auth/login");
            }

            req.params.id = req.user.id;
        }

        const delUser = await userCache.find(req.params.id);
        if (!delUser)
            return renderStatus(req, res, 404, res.__("common.error.user.404"));

        res.locals.premidPageInfo = res.__("premid.user", delUser.fullUsername);

        const owned = ({ owner }: { owner: { id: string } }) =>
            owner.id === req.params.id;
        const archived = ({ status }: delBot) => status.archived === true;
        const hidden = ({ status }: delBot) =>
            status.hidden || status.modHidden;

        const bots = await botCache.getAll();
        const ownBots = bots.filter(owned);
        const currentBots = ownBots.filter((bot) => !archived(bot));

        res.locals.pageType.user = true;

        res.render("templates/users/profile", {
            title: res.__("page.users.profile.title", delUser.fullUsername),
            subtitle: delUser.profile.bio,
            userProfile: delUser,
            req,
            userStatus: await discord.getStatus(delUser._id),
            userProfileIsBanned: await banned.check(delUser._id),
            botsOwner: currentBots.filter((bot) => !hidden(bot)),
            botsEditor: bots.filter(
                (bot) =>
                    !owned(bot) &&
                    bot.editors.includes(req.params.id) &&
                    !bot.status.archived
            ),
            archivedBots: ownBots.filter(archived),
            hiddenBots: currentBots.filter(hidden),
            serversOwner: (await serverCache.getAll()).filter(owned),
            templatesOwner: (await templateCache.getAll()).filter(owned)
        });
    }
}
