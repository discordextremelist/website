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

// What differs between a warning and a strike.
const PUNISHMENTS = {
    warn: {
        list: "warnings",
        audit: "ADD_WARNING",
        text: {
            premid: "premid.staff.staffManager.warn",
            title: "page.staff.manager.warn",
            subtitle: "page.staff.manager.warn.subtitle"
        }
    },
    strike: {
        list: "strikes",
        audit: "ADD_STRIKE",
        text: {
            premid: "premid.staff.staffManager.strike",
            title: "page.staff.manager.strike",
            subtitle: "page.staff.manager.strike.subtitle"
        }
    }
} as const;

type Punishment = keyof typeof PUNISHMENTS;

/**
 * Add the posted warning or strike to the staff member's record, audit it,
 * and go back to the staff manager.
 */
async function addPunishment(
    req: AuthedRequest,
    res: Response,
    kind: Punishment
) {
    const { list, audit } = PUNISHMENTS[kind];
    const punishment = {
        executor: req.user.id,
        reason: req.body.reason,
        date: Date.now()
    };

    await updateMember(
        req,
        res,
        {
            [`staffTracking.punishments.${list}`]: [
                ...req.attached.user!.staffTracking.punishments[list],
                punishment
            ]
        },
        audit,
        { new: punishment }
    );
}

export class GetWarn extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/staff-manager/punish/warn/:id", [
            variables,
            permission.assistant,
            userExists,
            permission.staffHierarchy
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        renderMemberForm(req, res, "warn", PUNISHMENTS.warn.text);
    }
}

export class PostWarn extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/staff-manager/punish/warn/:id", [
            variables,
            permission.assistant,
            userExists,
            permission.staffHierarchy
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        await addPunishment(req, res, "warn");
    }
}

export class GetStrike extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/staff-manager/punish/strike/:id", [
            variables,
            permission.assistant,
            userExists,
            permission.staffHierarchy
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        renderMemberForm(req, res, "strike", PUNISHMENTS.strike.text);
    }
}

export class PostStrike extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/staff-manager/punish/strike/:id", [
            variables,
            permission.assistant,
            userExists,
            permission.staffHierarchy
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        await addPunishment(req, res, "strike");
    }
}
