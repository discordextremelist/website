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
import { variables } from "../../../Util/Middleware/variables.ts";
import * as permission from "../../../Util/Middleware/permissions.ts";
import { renderStatus } from "../../../Util/Function/web/responses.ts";
import { userExists } from "../../../Util/Middleware/checks.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";

export class GetUserRank extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/rank", [
            variables,
            permission.auth,
            permission.assistant,
            userExists,
            permission.staffHierarchy
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        const targetUser: delUser = req.attached.user!;

        res.locals.premidPageInfo = res.__(
            "premid.user.modifyRank",
            targetUser.fullUsername
        );

        res.render("templates/users/staffActions/modifyRank", {
            title: res.__("page.users.modifyRank"),
            subtitle: res.__(
                "page.users.modifyRank.subtitle",
                targetUser.fullUsername
            ),
            user: req.user,
            req: req,
            targetUser: targetUser
        });
    }
}

export class PostUserRank extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/:id/rank", [
            variables,
            permission.auth,
            permission.assistant,
            userExists,
            permission.staffHierarchy
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        const targetUser: delUser = req.attached.user!;

        const { body } = req;

        if (
            req.user.db.rank.admin === false &&
            ["assistant", "admin"].includes(body.rank)
        )
            return renderStatus(
                req,
                res,
                403,
                res.__("page.users.modifyRank.assistantHierachyBlock.1")
            );

        // Each staff rank includes the ones below it.
        const rank = {
            admin: body.rank === "admin",
            assistant: ["assistant", "admin"].includes(body.rank),
            mod: ["mod", "assistant", "admin"].includes(body.rank),
            translator: body.translator === "on",
            tester: body.tester === "on",
            premium: body.premium === "on",
            covid: body.covid === "on"
        };

        await updateRecord(
            req,
            "user",
            targetUser._id,
            { rank },
            {
                type: "MODIFY_RANK",
                reason: body.reason,
                details: { old: { rank: targetUser.rank }, new: { rank } }
            }
        );

        res.redirect(`/users/${targetUser._id}`);
    }
}
