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
import { templateExists } from "../../../Util/Middleware/checks.ts";
import {
    removeListing,
    renderStaffForm
} from "../../../Util/Function/staff/staffActions.ts";

export class GetRemoveTemplate extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/remove", [
            variables,
            permission.auth,
            permission.mod,
            templateExists
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        renderStaffForm(
            req,
            res,
            "template",
            "remove",
            "trash",
            req.attached.template!
        );
    }
}

export class PostRemoveTemplate extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/:id/remove", [
            variables,
            permission.auth,
            permission.mod,
            templateExists
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        await removeListing(req, res, "template", req.attached.template!);
    }
}
