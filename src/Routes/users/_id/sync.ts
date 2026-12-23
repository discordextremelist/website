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
import type { APIUser, DiscordAPIError } from "discord.js";
import { Routes } from "discord.js";
import * as discord from "../../../Util/Services/discord/index.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import * as permission from "../../../Util/Middleware/permissions.ts";
import { userAvatar } from "../../../Util/Services/discord/cdn.ts";
import { discordErrorPage } from "../../../Util/Function/web/responses.ts";
import { resolveMe, userExists } from "../../../Util/Middleware/checks.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";

export class SyncUser extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/sync", [
            variables,
            permission.auth,
            resolveMe,
            userExists
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        const userProfile = req.attached.user!;

        await discord
            .restGet<APIUser>(Routes.user(req.params.id))
            .then(async (user: APIUser) => {
                const fields = {
                    name: user.username,
                    flags: user.public_flags,
                    avatar: userAvatar(req.params.id, user.avatar)
                } satisfies Partial<delUser>;

                await updateRecord(req, "user", req.params.id, fields, {
                    type: "SYNC_USER",
                    details: {
                        old: {
                            name: userProfile.name,
                            flags: userProfile.flags,
                            avatar: {
                                hash: userProfile.avatar.hash,
                                url: userProfile.avatar.url
                            }
                        } satisfies Partial<delUser>,
                        new: fields
                    }
                });

                res.redirect(`/users/${req.params.id}`);
            })
            .catch((error: DiscordAPIError) =>
                discordErrorPage(req, res, error)
            );
    }
}
