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
import * as functions from "../../Util/Function/web/viewHelpers.ts";
import { variables } from "../../Util/Middleware/variables.ts";
import { userExists } from "../../Util/Middleware/checks.ts";
import { STANDINGS } from "../../Util/Function/staff/staff.ts";
import {
    renderMemberForm,
    updateMember
} from "../../Util/Function/staff/manageMember.ts";

export class GetStanding extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/staff-manager/standing/:id", [
            variables,
            permission.assistant,
            userExists,
            permission.staffHierarchy
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        renderMemberForm(
            req,
            res,
            "standing",
            {
                premid: "premid.staff.staffManager.modifyStanding",
                title: "page.staff.manager.setStanding",
                subtitle: "page.staff.manager.setStanding.subtitle"
            },
            {
                standings: Object.entries(STANDINGS).map(([_id, emoji]) => ({
                    _id,
                    display: res.__(emoji)
                })),
                functions
            }
        );
    }
}

export class PostStanding extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/staff-manager/standing/:id", [
            variables,
            permission.assistant,
            userExists,
            permission.staffHierarchy
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        const standing = Object.keys(STANDINGS).includes(req.body.standing)
            ? req.body.standing
            : "Unmeasured";
        const { details } = req.attached.user!.staffTracking;

        await updateMember(
            req,
            res,
            { "staffTracking.details.standing": standing },
            "MODIFY_STANDING",
            { old: { standing: details.standing }, new: { standing } }
        );
    }
}
