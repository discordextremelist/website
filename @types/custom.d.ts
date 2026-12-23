/*
Discord Extreme List - Discord's unbiased list.

Copyright (C) 2020-2024 Carolina Mitchell, John Burke, Advaith Jagathesan
t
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

import type { Collection, Db, Document } from "mongodb";
import { Redis } from "ioredis";
import strings from "del-i18n/website/en-NZ.json" with { type: "json" };
import express from "express";

/**
 * Messages the site shows that del-i18n doesn't have, so people see their keys
 * instead. Take each one out once it's been added there.
 */
type MissingMessage =
    | "common.error.fetchFail.logs"
    | "common.rank.blacklist"
    | "common.social.bluesky"
    | "common.social.forgejo"
    | "common.social.mastodon"
    | "page.account.admin.delete.user.confirm"
    | "page.account.admin.delete.user.pre.confirm"
    | "page.account.admin.delete.user.text"
    | "page.bots.theme.useAutoAccent"
    | "page.bots.theme.useAutoAccent.details";

/** The database. IDs are strings unless a collection's type says otherwise. */
interface Database extends Omit<Db, "collection"> {
    collection<T extends Document = { _id: string; [field: string]: any }>(
        name: string
    ): Collection<T>;
}

declare global {
    var redis: Redis;
    var announcement: announcement;
    var libs: library[];
    var db: Database;
    var env_prod: boolean;

    /** A request that has passed `auth` (or a rank check), so `user` is set */
    type AuthedRequest = express.Request & { user: authUser };
}

declare module "sanitize-html" {
    interface IOptions {
        allowVulnerableTags?: boolean;
    }
}

declare module "discord.js" {
    interface GuildMember {
        order?: number;
        rank?: string;
        avatar: string | null;
        username?: string;
        discriminator?: string;
    }
}

declare module "express-serve-static-core" {
    /** Express types these as lists too, for wildcards. We have none. */
    interface ParamsDictionary {
        id: string;
        lang: string;
    }

    interface Request {
        session: any;
        user?: authUser;
        locale: any;
        setLocale(language: string): any;
        device: {
            type: string;
        };
        del: {
            version: string;
            node: string;
        };
        /** Set to `{}` by the `variables` middleware, then filled by the `*Exists` checks */
        attached: {
            bot?: delBot;
            server?: delServer;
            template?: delTemplate;
            // The user named by :id (not the logged-in user, which is req.user).
            user?: delUser;
        };
    }

    interface Response {
        session: any;
        user: any;
        /** get i18n string
         *
         * https://github.com/discordextremelist/i18n/tree/master/website
         * https://translate.discordextremelist.xyz
         */
        __(key: keyof typeof strings | MissingMessage, args?: any): string;
    }
}
