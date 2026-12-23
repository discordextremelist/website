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

// Checks shared by bot, server and template listings.

import { URL } from "url";
import type { Response } from "express";
import { type DiscordAPIError, OAuth2Scopes } from "discord.js";
import fetch from "node-fetch";
import * as discord from "../../Services/discord/index.ts";
import type { MessageKey } from "../common/types.ts";

export function isURL(string: string) {
    try {
        return new URL(string).protocol === "https:";
    } catch {
        return false;
    }
}

/** Whether a bot is approved, and neither it nor staff have hidden it. */
export const isListed = ({ status }: Pick<delBot, "status">): boolean =>
    status.approved && !status.archived && !status.hidden && !status.modHidden;

export function parseScopes(
    scopes: delBot["scopes"]
): OAuth2Scopes | `${OAuth2Scopes}+${OAuth2Scopes}` {
    if (!scopes) return OAuth2Scopes.Bot;
    if (scopes.bot && scopes.slashCommands) {
        return `${OAuth2Scopes.Bot}+${OAuth2Scopes.ApplicationsCommands}` as const;
    } else if (scopes.slashCommands) {
        return OAuth2Scopes.ApplicationsCommands;
    } else return OAuth2Scopes.Bot;
}

/**
 * Whether the logged-in user may manage `listing`: they own it, they're one of
 * its editors (when `editors` is set), or they hold the assistant rank.
 *
 * This is the exact negation of the inline guards it replaced, which denied
 * when \`rank.assistant === false\`. So a user record with no assistant field
 * counts as allowed, and the checks short-circuit in the same order.
 */
export function ownsOrAssistant(
    req: AuthedRequest,
    listing: { owner: { id: string }; editors?: string[] },
    {
        editors = false,
        staffRank = "assistant"
    }: { editors?: boolean; staffRank?: "assistant" | "mod" } = {}
): boolean {
    return (
        listing.owner.id === req.user.id ||
        // Only bot routes pass `editors: true`, and delBot.editors is required.
        (editors && listing.editors!.includes(req.user.id)) ||
        req.user.db.rank[staffRank] !== false
    );
}

/**
 * Ask WidgetBot's API whether it can see the guild or channel `id`: true if
 * its reply has that id, false if it doesn't or the request fails, and null
 * for an empty reply (the bot form's server check has never reported those).
 */
export async function widgetbotFinds(
    kind: "guild" | "channel",
    id: string
): Promise<boolean | null> {
    try {
        const reply = await fetch("https://stonks.widgetbot.io/api/graphql", {
            method: "post",
            body: JSON.stringify({ query: `{${kind}(id:"${id}"){id}}` }),
            headers: { "Content-Type": "application/json" }
        });
        const data: any = await reply.json();
        if (!data) return null;
        return Boolean(data[kind]?.id);
    } catch {
        return false;
    }
}

const LINK_ERRORS = {
    supportServer: "common.error.listing.arr.invalidURL.supportServer",
    website: "common.error.listing.arr.invalidURL.website",
    donationUrl: "common.error.listing.arr.invalidURL.donation",
    repo: "common.error.listing.arr.invalidURL.repo",
    banner: "common.error.listing.arr.invalidURL.banner"
} as const;

/**
 * For each named link field that is filled in but is not a URL, the translated
 * error message, in the order the fields were given.
 */
export function invalidLinkErrors(
    body: Record<string, any>,
    res: Response,
    fields: (keyof typeof LINK_ERRORS)[]
): string[] {
    return fields
        .filter((field) => body[field] && !isURL(body[field]))
        .map((field) => res.__(LINK_ERRORS[field]));
}

/** The names of the ticked checkboxes, in `names`' order. */
export const tickedNames = (
    body: Record<string, unknown>,
    names: Record<string, string>
): string[] =>
    Object.entries(names)
        .filter(([field]) => body[field] === true)
        .map(([, name]) => name);

/** Validation messages for a listing's short description. */
export function shortDescriptionErrors(
    body: Record<string, any>,
    res: Response
): string[] {
    if (!body.shortDescription)
        return [res.__("common.error.listing.arr.shortDescRequired")];
    if (body.shortDescription.length > 200)
        return [res.__("common.error.listing.arr.shortDescTooLong")];
    return [];
}

/** The messages for a Discord ID that isn't one, or is too long to be one. */
export const idErrors = (
    id: string,
    res: Response,
    invalid: MessageKey,
    tooLong: MessageKey
): string[] => [
    ...(Number.isNaN(id) || id.includes(" ") ? [res.__(invalid)] : []),
    ...(id.length > 32 ? [res.__(tooLong)] : [])
];

/**
 * Validation messages for the ID of a server or channel to show in a widget:
 * its shape and length, then whether Discord has it at `route`, then whether
 * widgetbot can see it. Each check only runs if the ones before it passed.
 */
export async function widgetTargetErrors(
    kind: "guild" | "channel",
    id: string,
    route: `/${string}`,
    res: Response,
    messages: {
        invalid: MessageKey;
        tooLong: MessageKey;
        nonexistent: MessageKey;
        notFound: MessageKey;
    }
): Promise<string[]> {
    const errors = idErrors(id, res, messages.invalid, messages.tooLong);

    if (errors.length === 0)
        await discord.bot.rest.get(route).catch((e: DiscordAPIError) => {
            if ([400, 404].includes(Number(e.code)))
                errors.push(res.__(messages.nonexistent));
        });

    if (errors.length === 0) {
        const found = await widgetbotFinds(kind, id);
        // An empty reply (null) has only ever counted against channels.
        if (found === false || (found === null && kind === "channel"))
            errors.push(res.__(messages.notFound));
    }

    return errors;
}

/**
 * Display names of the community tag checkboxes ticked on a server or template
 * listing form. Servers add a few more of their own (see tagHandler).
 */
export const communityTags = (body: Record<string, unknown>): string[] =>
    tickedNames(body, {
        gaming: "Gaming",
        music: "Music",
        mediaEntertain: "Media & Entertainment",
        createArts: "Creative Arts",
        sciTech: "Science & Tech",
        edu: "Education",
        fashBeaut: "Fashion & Beauty",
        relIdentity: "Relationships & Identity",
        travelCuis: "Travel & Food",
        fitHealth: "Fitness & Health",
        finance: "Finance"
    });
