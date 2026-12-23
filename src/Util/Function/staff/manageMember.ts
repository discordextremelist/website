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

// Shared by the staff manager's pages about one staff member: warnings,
// strikes, standing and away status.

import type { Response } from "express";
import { updateRecord } from "../common/records.ts";
import type { MessageKey } from "../common/types.ts";

/** The form `template` about the staff member userExists attached. */
export function renderMemberForm(
    req: AuthedRequest,
    res: Response,
    template: "warn" | "strike" | "standing" | "away",
    text: { title: MessageKey; subtitle: MessageKey; premid?: MessageKey },
    extra: Record<string, unknown> = {}
) {
    const user = req.attached.user!;

    if (text.premid)
        res.locals.premidPageInfo = res.__(text.premid, user.fullUsername);

    res.render(`templates/staff/staffManagement/${template}`, {
        title: res.__(text.title),
        subtitle: res.__(text.subtitle, user.fullUsername),
        req,
        user,
        ...extra
    });
}

/**
 * Change the staff member's record, audit it with the posted reason, and go
 * back to the staff manager. Their cached record isn't refreshed.
 */
export async function updateMember(
    req: AuthedRequest,
    res: Response,
    fields: Record<string, unknown>,
    type: string,
    details: unknown
) {
    await updateRecord(
        req,
        "user",
        req.params.id,
        fields,
        { type, reason: req.body.reason, details },
        { refreshCache: false }
    );

    res.redirect("/staff/staff-manager");
}
