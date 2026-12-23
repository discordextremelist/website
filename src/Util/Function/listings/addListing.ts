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

import type { Response } from "express";
import type { OptionalUnlessRequiredId } from "mongodb";
import { caches, type ListingKind } from "../../Services/cache/caches.ts";
import * as discord from "../../Services/discord/index.ts";
import { recordAudit } from "../staff/recordAudit.ts";
import { jsonOk } from "../web/responses.ts";
import { logListingEvent } from "./websiteLog.ts";

const SUBMITTED = {
    bot: "SUBMIT_BOT",
    server: "SUBMIT_SERVER",
    template: "SUBMIT_TEMPLATE"
} as const;

/**
 * Store a listing someone submitted, and answer the form. `audited` is the
 * audit entry's copy, if it isn't the listing itself. Only a bot's audit entry
 * has a target, and only its reply has no ID.
 */
export async function addListing(
    req: AuthedRequest,
    res: Response,
    kind: ListingKind,
    listing: delBot | delServer | delTemplate,
    audited = listing
) {
    const { _id, name } = listing;
    const isBot = kind === "bot";

    await global.db
        .collection<{ _id: string }>(caches[kind].name)
        .insertOne(listing as OptionalUnlessRequiredId<{ _id: string }>);

    await logListingEvent(req, kind, "added", { _id, name });

    await recordAudit({
        type: SUBMITTED[kind],
        executor: req.user.id,
        ...(isBot ? { target: _id } : {}),
        details: { new: audited }
    });
    await caches[kind].update(_id);
    await discord.postWebMetric(kind);

    return jsonOk(res, isBot ? {} : { id: _id });
}
