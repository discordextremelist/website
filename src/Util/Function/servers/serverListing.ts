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

// Helpers shared by the server submit and edit handlers.

import { SERVER_ONLY_TAGS } from "../listings/tags.ts";
import type { Request, Response } from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import type { ParsedQs } from "qs";
import type { APIInvite, DiscordAPIError } from "discord.js";
import { RESTJSONErrorCodes, Routes } from "discord.js";
import { listingCodeError } from "../listings/listingCode.ts";
import {
    communityTags,
    invalidLinkErrors,
    shortDescriptionErrors,
    tickedNames,
    widgetTargetErrors
} from "../listings/listing.ts";
import * as discord from "../../Services/discord/index.ts";
import { discordErrorJson, jsonError, refuseIf } from "../web/responses.ts";
import type { InviteGuild } from "./serverRecords.ts";

/**
 * Validation messages for a server listing form, in the order the handlers
 * have always reported them. `maxInvite` is the longest invite code allowed.
 */
export async function serverListingErrors(
    body: Record<string, any>,
    res: Response,
    maxInvite: number
): Promise<string[]> {
    return [
        ...listingCodeError(body.invite, res, "invite", maxInvite),
        ...invalidLinkErrors(body, res, ["website", "donationUrl"]),
        ...(body.previewChannel
            ? await widgetTargetErrors(
                  "channel",
                  body.previewChannel,
                  Routes.channel(body.previewChannel),
                  res,
                  {
                      invalid: "common.error.server.arr.previewChannel.invalid",
                      tooLong: "common.error.server.arr.previewChannel.tooLong",
                      nonexistent:
                          "common.error.server.arr.previewChannel.nonexistent",
                      notFound:
                          "common.error.listing.arr.widgetbot.channelNotFound"
                  }
              )
            : []),
        ...shortDescriptionErrors(body, res),
        ...(body.longDescription
            ? []
            : [res.__("common.error.listing.arr.longDescRequired")])
    ];
}

/**
 * Look up the invite a server listing form gives, and run `handle` with it and
 * its server. The form gets a JSON error instead if the invite isn't for a
 * server, `refuse` answers for that server (returning true), the invite can
 * expire, or the lookup or `handle` fails.
 */
export function withServerInvite(
    req: AuthedRequest,
    res: Response,
    refuse: (guild: InviteGuild) => boolean | Promise<boolean>,
    handle: (invite: APIInvite, guild: InviteGuild) => Promise<unknown>
) {
    const invalid = res.__("common.error.listing.arr.invite.invalid");

    discord
        .fetchInvite(req.body.invite)
        .then(async (invite: APIInvite) => {
            // A group-DM invite has no guild, so there's no server to list.
            if (!invite.guild) return jsonError(res, 400, [invalid]);

            if (await refuse(invite.guild)) return;

            if (invite.expires_at)
                return jsonError(res, 400, [
                    res.__("common.error.server.invite.expires")
                ]);

            return handle(invite, invite.guild);
        })
        .catch((error: DiscordAPIError) =>
            discordErrorJson(
                res,
                error,
                RESTJSONErrorCodes.UnknownInvite,
                invalid
            )
        );
}

export let reviewRequired = false; // Needs to be outside the functions, or it cannot be referenced outside x function - AJ

const { contCreat, nsfw } = SERVER_ONLY_TAGS;

export function tagHandler(
    req: Request<ParamsDictionary, any, any, ParsedQs>,
    server: false | delServer
) {
    const tags = [
        ...communityTags(req.body),
        // LGBT has its own rules, below.
        ...tickedNames(req.body, { contCreat, nsfw })
    ];

    if (req.body.lgbt === true) {
        tags.push("LGBT");
        if (server) {
            if (!server.tags.includes("LGBT")) reviewRequired = true;
            if (
                server.tags.includes("LGBT") &&
                server.status.reviewRequired === true
            )
                reviewRequired = true;
        } else reviewRequired = true;
    }

    return tags;
}

/**
 * Only servers waiting for an LGBTQ+ review can be approved or declined.
 * Answers with the error page and returns true if this one isn't.
 */
export const notInReview = (req: AuthedRequest, res: Response) =>
    refuseIf(
        !req.attached.server!.status?.reviewRequired,
        res,
        "common.error.server.notInQueue"
    );
