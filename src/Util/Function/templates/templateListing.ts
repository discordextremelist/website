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
import type { APITemplate, DiscordAPIError } from "discord.js";
import { RESTJSONErrorCodes, Routes } from "discord.js";
import * as discord from "../../Services/discord/index.ts";
import { shortDescriptionErrors } from "../listings/listing.ts";
import { listingCodeError } from "../listings/listingCode.ts";
import { discordErrorJson } from "../web/responses.ts";

type TemplateGuildFields = Pick<
    delTemplate,
    | "region"
    | "locale"
    | "afkTimeout"
    | "verificationLevel"
    | "defaultMessageNotifications"
    | "explicitContent"
    | "roles"
    | "channels"
>;

/**
 * The fields of a template listing that come from Discord's snapshot of the
 * source server, in the order the listing stores them. Shared by template
 * submit, edit, sync and autosync, for both the record and its audit entry.
 */
export function templateGuildFields(
    template: APITemplate
): TemplateGuildFields {
    // discord-api-types reuses the "create a server" request body for this
    // snapshot, so every field below is typed optional. Discord's template
    // responses always include them (checked against the example template in
    // Discord's docs), hence the assertions.
    return {
        region: template.serialized_source_guild.region!,
        locale: template.serialized_source_guild.preferred_locale,
        afkTimeout: template.serialized_source_guild.afk_timeout!,
        verificationLevel: template.serialized_source_guild.verification_level!,
        defaultMessageNotifications:
            template.serialized_source_guild.default_message_notifications!,
        explicitContent:
            template.serialized_source_guild.explicit_content_filter!,
        roles: template.serialized_source_guild.roles!.map((c) => {
            return { name: c.name!, color: c.color! };
        }),
        channels: template.serialized_source_guild.channels!.map((c) => {
            return { name: c.name, type: c.type!, nsfw: c.nsfw };
        })
    };
}

/**
 * Validation messages for a template listing form, in the order the handlers
 * have always reported them.
 */
export const templateListingErrors = (
    body: Record<string, any>,
    res: Response
): string[] => [
    ...listingCodeError(body.code, res, "template", 2000),
    ...shortDescriptionErrors(body, res)
];

/**
 * Look up the template a listing form gives, and run `handle` with it. If the
 * lookup or `handle` fails, the form gets a JSON error.
 */
export const withTemplate = (
    req: AuthedRequest,
    res: Response,
    handle: (template: APITemplate) => Promise<unknown>
) =>
    discord
        .restGet<APITemplate>(Routes.template(req.body.code))
        .then(handle)
        .catch((error: DiscordAPIError) =>
            discordErrorJson(
                res,
                error,
                RESTJSONErrorCodes.UnknownGuildTemplate,
                res.__("common.error.template.arr.invite.invalid")
            )
        );
