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

import type { Request, Response } from "express";
import { PathRoute } from "../route.ts";
import { botCache } from "../../Util/Services/cache/caches.ts";
import { variables } from "../../Util/Middleware/variables.ts";
import type {
    BotTags,
    BotQueryTagFilterParams
} from "../../Util/Function/common/types.ts";
import { paginate } from "../../Util/Function/common/array.ts";
import { BOT_TAGS } from "../../Util/Function/bots/botListing.ts";
import { isListed } from "../../Util/Function/listings/listing.ts";

/** The bots this visitor's list can show. */
const commonFilter = (bot: delBot, req: Request) =>
    isListed(bot) &&
    !bot.status.siteBot &&
    !bot.status.blacklist &&
    (!req.user?.db?.preferences.hideNSFW || !bot.labels?.nsfw);

/** A `?tag=` filter for one of the tags on the listing form. */
const tagFilter = (
    tag: keyof typeof BOT_TAGS,
    icon: string
): BotQueryTagFilterParams => ({
    icon,
    title: `common.bots.title.${tag}`,
    subtitle: (res) => res.__(`common.bots.subtitle.filter.${tag}`),
    filter: (bot) => bot.tags.includes(BOT_TAGS[tag])
});

const tagMap: Record<BotTags, BotQueryTagFilterParams> = {
    slashcommands: {
        icon: "fa-slash fa-flip-horizontal has-text-blurple",
        title: "common.bots.title.applicationCommands",
        subtitle: (res) =>
            res.__("common.bots.subtitle.filter.applicationCommands", {
                a: '<a class="has-text-info" href="https://support.discord.com/hc/en-us/articles/1500000368501-Slash-Commands-FAQ" target="_blank" rel="noopener">',
                a2: '<a class="has-text-info" href="https://discord.com/developers/docs/interactions/application-commands#user-commands" target="_blank" rel="noopener">',
                ea: "</a>"
            }),
        filter: (bot, req) => bot.scopes?.slashCommands ?? false
    },
    fun: tagFilter("fun", "fa-grin-squint-tears has-text-link"),
    social: tagFilter("social", "fa-comments-alt has-text-info"),
    economy: tagFilter("economy", "fa-comments-dollar has-text-success"),
    utility: tagFilter("utility", "fa-cogs has-text-orange"),
    moderation: tagFilter("moderation", "fa-gavel has-text-danger"),
    multipurpose: tagFilter("multipurpose", "fa-ball-pile has-text-magenta"),
    music: tagFilter("music", "fa-comment-music has-text-pink")
};

/** The bot list, optionally filtered by `?tag=`. */
export class GetBots extends PathRoute<"get"> {
    constructor() {
        super("get", "/", [variables]);
    }

    async handle(req: Request, res: Response) {
        res.locals.premidPageInfo = res.__("premid.bots");
        let icon = "fa-robot has-text-default";
        let title = res.__("common.bots.discord");
        let subtitle = res.__("common.bots.subtitle");
        let pageParam = "?page=";
        let bots = (await botCache.getAll()).filter((bot) =>
            commonFilter(bot, req)
        );
        if (req.query.tag) {
            pageParam = `?tag=${req.query.tag}&page=`;
            let tag = (req.query.tag as string).toLowerCase() as BotTags;
            let props = tagMap[tag];
            if (props) {
                icon = props.icon;
                title = res.__(props.title);
                subtitle = props.subtitle(res);
                bots = bots.filter((bot) => props.filter(bot, req));
            }
        }
        const { shown, pagination } = paginate(req, bots, pageParam);
        res.render("templates/bots/index", {
            title,
            subtitle,
            req,
            bots,
            icon: icon,
            botsPgArr: shown,
            ...pagination
        });
    }
}
