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

import type { Request } from "express";
import { recordAudit } from "../../Function/staff/recordAudit.ts";

global.announcement = {
    active: false,
    message: "",
    colour: "",
    foreground: ""
} as any;

export function getAnnouncement() {
    return global.announcement;
}

export async function updateAnnouncement(
    announcement: {
        active: boolean;
        message: string;
        colour: string;
        foreground: string;
    },
    req: Request
) {
    await global.db
        .collection("webOptions")
        .updateOne({ _id: "announcement" }, { $set: announcement });

    const { active, message, colour, foreground } = global.announcement;

    await recordAudit({
        type: announcement.active
            ? "UPDATE_ANNOUNCEMENT"
            : "RESET_ANNOUNCEMENT",
        // Only called from staff routes, which run permission.assistant first.
        executor: req.user!.id,
        target: "announcement",
        reason: req.body.reason,
        details: {
            old: { announcement: { active, message, colour, foreground } },
            new: { announcement }
        }
    });

    global.announcement = { ...announcement } as any;
}

export async function updateCache() {
    const doc = await global.db
        .collection<announcement>("webOptions")
        .findOne({ _id: "announcement" });
    // If the document has gone missing, keep the last value: every page's nav
    // reads announcement.active.
    if (doc) global.announcement = doc;
    return;
}
