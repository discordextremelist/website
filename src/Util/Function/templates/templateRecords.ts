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

// The documents and audit entries written when a template listing is
// submitted, edited or synced.

import type { APITemplate } from "discord.js";
import { guildIcon } from "../../Services/discord/cdn.ts";
import { templateGuildFields } from "./templateListing.ts";

/** The template's creator, as Discord reports them. */
const creator = (template: APITemplate) => ({
    id: template.creator.id,
    username: template.creator.username,
    discriminator: template.creator.discriminator
});

/** A stored template's copy of the source-server fields, for audit entries. */
const storedGuildFields = (stored: delTemplate) => ({
    region: stored.region,
    locale: stored.locale,
    afkTimeout: stored.afkTimeout,
    verificationLevel: stored.verificationLevel,
    defaultMessageNotifications: stored.defaultMessageNotifications,
    explicitContent: stored.explicitContent,
    roles: stored.roles,
    channels: stored.channels
});

/**
 * What a sync $sets from Discord (the template page's sync button and
 * AutoSync), which is also the SYNC_TEMPLATE entry's `new` copy.
 */
export const syncedTemplateFields = (template: APITemplate) =>
    ({
        name: template.name,
        ...templateGuildFields(template),
        usageCount: template.usage_count,
        creator: creator(template),
        icon: guildIcon(
            template.source_guild_id,
            template.serialized_source_guild.icon_hash
        )
    }) satisfies Partial<delTemplate>;

/**
 * The SYNC_TEMPLATE entry's `old` copy. Its creator is the new one, as it
 * always was.
 */
export const syncedTemplateAuditBefore = (
    template: APITemplate,
    stored: delTemplate
) =>
    ({
        name: stored.name,
        ...storedGuildFields(stored),
        usageCount: stored.usageCount,
        creator: creator(template),
        icon: {
            hash: stored.icon.hash,
            url: stored.icon.url
        }
    }) satisfies Partial<delTemplate>;

/** The fields submit and edit both save from Discord and the form. */
const formFields = (
    req: AuthedRequest,
    template: APITemplate,
    tags: string[]
) => ({
    ...syncedTemplateFields(template),
    shortDesc: req.body.shortDescription,
    longDesc: req.body.longDescription,
    tags
});

const links = (linkToServerPage: boolean, code: string) => ({
    linkToServerPage,
    template: `https://discord.new/${code}`
});

/**
 * The document a submitted template is stored as, which is also the
 * SUBMIT_TEMPLATE entry's `new` copy.
 */
export const submittedTemplate = (
    req: AuthedRequest,
    template: APITemplate,
    tags: string[]
) =>
    ({
        _id: template.code,
        ...formFields(req, template, tags),
        fromGuild: template.source_guild_id,
        owner: {
            id: req.user.id
        },
        links: links(false, template.code)
    }) satisfies delTemplate;

/** What an edit $sets. */
export const editedTemplateFields = (
    req: AuthedRequest,
    template: APITemplate,
    stored: delTemplate,
    tags: string[],
    linkToServerPage: boolean
) =>
    ({
        ...formFields(req, template, tags),
        links: links(linkToServerPage, stored._id)
    }) satisfies Partial<delTemplate>;

/**
 * The EDIT_TEMPLATE entry's `old` copy. Its creator and link-to-server-page
 * setting are the new ones, as they always were.
 */
export const editedTemplateAuditBefore = (
    template: APITemplate,
    stored: delTemplate,
    linkToServerPage: boolean
) =>
    ({
        ...syncedTemplateAuditBefore(template, stored),
        shortDesc: stored.shortDesc,
        longDesc: stored.longDesc,
        tags: stored.tags,
        fromGuild: stored.fromGuild,
        links: links(linkToServerPage, stored._id)
    }) satisfies Partial<delTemplate>;
