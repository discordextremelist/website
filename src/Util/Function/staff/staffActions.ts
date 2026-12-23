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

// Shared by the staff actions on listings: approve, decline, remove, hide.

import type { Response } from "express";
import { type ListingKind, userCache } from "../../Services/cache/caches.ts";
import * as discord from "../../Services/discord/index.ts";
import { deleteRecord } from "../common/records.ts";
import type { MessageKey } from "../common/types.ts";
import { messageListingOwner } from "../listings/ownerMessage.ts";
import { logListingEvent } from "../listings/websiteLog.ts";
import { refuseIf } from "../web/responses.ts";
import { postedReason } from "./audit.ts";
import { staffReasons } from "./staffReasons.ts";
import { renderPage } from "../web/views.ts";

/** What a staff member did. "other" only counts towards their totals. */
export type StaffAction =
    | "approved"
    | "unapprove"
    | "declined"
    | "remove"
    | "modHidden"
    | "other";

/**
 * Count a staff action on the staff member's record: the total and, unless
 * it's "other", the action itself, both all-time and for this week. Then
 * refresh their cached record.
 */
export async function recordStaffAction(
    userId: string,
    kind: ListingKind,
    action: StaffAction
) {
    const field = {
        bot: "handledBots",
        server: "handledServers",
        template: "handledTemplates"
    }[kind];
    const counters = action === "other" ? ["total"] : ["total", action];
    const counts: Record<string, number> = {};
    for (const period of ["allTime", "thisWeek"])
        for (const counter of counters)
            counts[`staffTracking.${field}.${period}.${counter}`] = 1;

    await global.db
        .collection("users")
        .updateOne({ _id: userId }, { $inc: counts });
    await userCache.update(userId);
}

/**
 * Staff removing, declining or hiding a listing must give a reason unless
 * they're an admin. When it's missing, render the 400 page and return true,
 * so the handler can stop.
 */
export const reasonMissing = (req: AuthedRequest, res: Response): boolean =>
    refuseIf(
        !req.body.reason && !req.user.db.rank.admin,
        res,
        "common.error.reasonRequired"
    );

/**
 * The form where staff pick and write their reason for doing `action` to a
 * listing. Its cancel button goes to `cancelURL`, or else the listing's page.
 */
export function renderStaffForm(
    req: AuthedRequest,
    res: Response,
    kind: ListingKind,
    action: "unapprove" | "decline" | "hide" | "remove",
    icon: string,
    listing: { _id: string; name: string },
    cancelURL = `/${kind}s/${listing._id}`
) {
    // Not every kind has every action, and only ones with messages have a form.
    const text = (key: string, name?: string) =>
        name === undefined
            ? res.__(key as MessageKey)
            : res.__(key as MessageKey, name);

    res.locals.premidPageInfo = text(`premid.${kind}s.${action}`, listing.name);

    renderPage(res, "staff/reason", {
        title: text(`page.${kind}s.${action}.title`),
        subtitle: text(`page.${kind}s.${action}.subtitle`, listing.name),
        icon,
        reasons: staffReasons(kind, req.user.db.rank.admin === true),
        placeholder: text(`page.remove.${kind}s.placeholder`),
        // The bot forms have never put the language in this link.
        cancelURL: (kind === "bot" ? "" : res.locals.linkPrefix) + cancelURL
    });
}

/**
 * Tell the website log and the listing's owner that staff did `event` to it,
 * and the reason they gave. `beforeMessage` runs between the two.
 */
export async function announceStaffAction(
    req: AuthedRequest,
    kind: ListingKind,
    event: "unapproved" | "declined" | "hidden" | "removed",
    listing: { _id: string; name: string; owner: { id: string } },
    beforeMessage?: () => Promise<unknown>
) {
    const reason: string | undefined = req.body.reason;

    await logListingEvent(req, kind, event, listing, { reason });
    await beforeMessage?.();
    await messageListingOwner(listing.owner.id, kind, event, listing, {
        reason
    });
}

/**
 * Staff removing a server or template, from the form renderStaffForm shows.
 * It's deleted; a removed bot is only archived (see bots/_id/remove.ts).
 */
export async function removeListing(
    req: AuthedRequest,
    res: Response,
    kind: "server" | "template",
    listing: { _id: string; name: string; owner: { id: string } }
) {
    if (reasonMissing(req, res)) return;

    await deleteRecord(req, kind, req.params.id, {
        type: kind === "server" ? "REMOVE_SERVER" : "REMOVE_TEMPLATE",
        ...postedReason(req, kind)
    });

    await announceStaffAction(req, kind, "removed", listing);
    await discord.postWebMetric(kind);

    res.redirect(`/${kind}s`);
}
