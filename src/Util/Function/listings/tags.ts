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

// The tags listings can have. The listing forms, the listing pages and the bot
// list all show them from here.

import type { MessageKey } from "../common/types.ts";

type Tag = {
    /** How it's stored on the listing. */
    name: string;
    label: MessageKey;
    /** One of the site's colours, as in is-link and has-text-link. */
    colour: string;
};

/** Bots' tags, by the name of their checkbox and of their ?tag= filter. */
export const BOT_TAGS = {
    fun: {
        name: "Fun",
        label: "page.bots.tag.fun",
        colour: "link",
        icon: "fa-grin-squint-tears"
    },
    social: {
        name: "Social",
        label: "page.bots.tag.social",
        colour: "info",
        icon: "fa-comments-alt"
    },
    economy: {
        name: "Economy",
        label: "page.bots.tag.economy",
        colour: "success",
        icon: "fa-comments-dollar"
    },
    utility: {
        name: "Utility",
        label: "page.bots.tag.utility",
        colour: "orange",
        icon: "fa-cogs"
    },
    moderation: {
        name: "Moderation",
        label: "page.bots.tag.moderation",
        colour: "danger",
        icon: "fa-gavel"
    },
    multipurpose: {
        name: "Multipurpose",
        label: "page.bots.tag.multipurpose",
        colour: "magenta",
        icon: "fa-ball-pile"
    },
    music: {
        name: "Music",
        label: "common.tags.music",
        colour: "pink",
        icon: "fa-comment-music"
    }
} as const satisfies Record<string, Tag & { icon: string }>;

/** Servers' and templates' tags, by the name of their checkbox. */
export const COMMUNITY_TAGS = {
    gaming: { name: "Gaming", label: "common.tags.gaming", colour: "link" },
    music: { name: "Music", label: "common.tags.music", colour: "info" },
    mediaEntertain: {
        name: "Media & Entertainment",
        label: "common.tags.mediaEntertainment",
        colour: "success"
    },
    createArts: {
        name: "Creative Arts",
        label: "common.tags.creativeArts",
        colour: "orange"
    },
    sciTech: {
        name: "Science & Tech",
        label: "common.tags.scienceTech",
        colour: "danger"
    },
    edu: {
        name: "Education",
        label: "common.tags.education",
        colour: "magenta"
    },
    fashBeaut: {
        name: "Fashion & Beauty",
        label: "common.tags.fashionBeauty",
        colour: "pink"
    },
    relIdentity: {
        name: "Relationships & Identity",
        label: "common.tags.relationshipIdentity",
        colour: "link"
    },
    fitHealth: {
        name: "Fitness & Health",
        label: "common.tags.fitnessHealth",
        colour: "info"
    },
    travelCuis: {
        name: "Travel & Food",
        label: "common.tags.travelFood",
        colour: "success"
    },
    finance: { name: "Finance", label: "common.tags.finance", colour: "orange" }
} as const satisfies Record<string, Tag>;

/** The tags only servers have. */
export const SERVER_ONLY_TAGS = {
    contCreat: {
        name: "Content Creation",
        label: "common.tags.contCreat",
        colour: "danger"
    },
    nsfw: { name: "NSFW", label: "common.tags.nsfw", colour: "pink" },
    lgbt: { name: "LGBT", label: "common.tags.lgbt", colour: "magenta" }
} as const satisfies Record<string, Tag>;

export const SERVER_TAGS = { ...COMMUNITY_TAGS, ...SERVER_ONLY_TAGS };
