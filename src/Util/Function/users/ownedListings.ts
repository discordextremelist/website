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
import { caches, type ListingKind } from "../../Services/cache/caches.ts";
import * as discord from "../../Services/discord/index.ts";
import { deleteRecord } from "../common/records.ts";
import { logListingEvent } from "../listings/websiteLog.ts";

type OwnedListings = {
    bots: delBot[];
    servers: delServer[];
    templates: delTemplate[];
};

/** The documents in `kind`'s collection that `ownerId` owns. */
const ownedBy = <T>(kind: ListingKind, ownerId: string) =>
    global.db
        .collection(caches[kind].name)
        .find({ "owner.id": ownerId })
        .toArray() as Promise<T[]>;

/** Every bot, server and template `ownerId` owns, straight from the database. */
export const ownedListings = async (
    ownerId: string
): Promise<OwnedListings> => ({
    bots: await ownedBy<delBot>("bot", ownerId),
    servers: await ownedBy<delServer>("server", ownerId),
    templates: await ownedBy<delTemplate>("template", ownerId)
});

/**
 * Delete `listings` because their owner's account is being deleted, `req`
 * being whoever is deleting it: each goes from the database and the cache,
 * with a DELETE_* audit entry and a website log line.
 */
export async function deleteListings(
    req: AuthedRequest,
    { bots, servers, templates }: OwnedListings
) {
    const listings = { bot: bots, server: servers, template: templates };

    for (const kind of ["bot", "server", "template"] as const)
        for (const listing of listings[kind]) {
            await deleteRecord(req, kind, listing._id, {
                type: DELETED[kind],
                reason: "Owner deleted their data and account."
            });

            await logListingEvent(req, kind, "deleted", listing);
        }
}

/** The audit type for an owner deleting each kind of listing. */
const DELETED = {
    bot: "DELETE_BOT",
    server: "DELETE_SERVER",
    template: "DELETE_TEMPLATE"
} as const;

/** The owner deleting `listing` from its page. */
export async function deleteOwnListing(
    req: AuthedRequest,
    res: Response,
    kind: ListingKind,
    listing: { _id: string; name: string }
) {
    await logListingEvent(req, kind, "deleted", listing);
    await deleteRecord(req, kind, req.params.id, { type: DELETED[kind] });
    await discord.postWebMetric(kind);

    res.redirect("/users/@me");
}
