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
import { userExists } from "../../Util/Middleware/checks.ts";
import {
    renderMemberForm,
    updateMember
} from "../../Util/Function/staff/manageMember.ts";

/** Mark the staff member as away with `message`, or as back. */
const setAway = (
    req: AuthedRequest,
    res: Response,
    type: "UPDATE_AWAY" | "RESET_AWAY",
    status: boolean,
    message: string
) => {
    const { away } = req.attached.user!.staffTracking.details;

    return updateMember(
        req,
        res,
        {
            "staffTracking.details.away.status": status,
            "staffTracking.details.away.message": message
        },
        type,
        {
            old: { away: { status: away.status, message: away.message } },
            new: { away: { status, message } }
        }
    );
};

export class GetAway extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/staff-manager/away/:id", [
            variables,
            permission.assistant,
            userExists,
            permission.staffHierarchy
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        renderMemberForm(req, res, "away", {
            title: "page.staff.manager.setAway",
            subtitle: "page.staff.manager.setAway.subtitle"
        });
    }
}

export class PostAway extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/staff-manager/away/:id", [
            variables,
            permission.assistant,
            userExists,
            permission.staffHierarchy
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        await setAway(req, res, "UPDATE_AWAY", true, req.body.reason);
    }
}

export class ResetAway extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/staff-manager/away/:id/reset", [
            variables,
            permission.assistant,
            userExists,
            permission.staffHierarchy
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        await setAway(req, res, "RESET_AWAY", false, "");
    }
}
