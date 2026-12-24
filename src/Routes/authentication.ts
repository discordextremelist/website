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

import express from "express";
import passport from "passport";
import * as discord from "../Util/Services/discord/index.ts";
import type { RESTPutAPIGuildMemberJSONBody } from "discord.js";
import { OAuth2Scopes, Routes, DiscordAPIError } from "discord.js";
import { userCache } from "../Util/Services/cache/caches.ts";
import { DAPI } from "../Util/Services/discord/index.ts";
import { DiscordStrategy } from "../Util/Services/discord/oauth.ts";

import settings from "../../settings.json" with { type: "json" };
import * as tokenManager from "../Util/Services/access/adminTokenManager.ts";
import { renderStatus } from "../Util/Function/web/responses.ts";
import {
    discordIdentity,
    newUserRecord
} from "../Util/Function/users/userRecords.ts";

const router = express.Router();

passport.use(
    new DiscordStrategy((accessToken, refreshToken, params, profile, done) =>
        done(null, { ...profile, ...params, accessToken, refreshToken })
    )
);

passport.serializeUser((user, done) => done(null, user));
// The session holds whatever serializeUser stored, so it's a user object.
passport.deserializeUser((user, done) => done(null, user as Express.User));

router.use(express.json());
router.use(express.urlencoded({ extended: true }));

/** Send someone to Discord to log in, or finish the login once they're back. */
const discordLogin = (scope: string | string[]) =>
    passport.authenticate("discord", {
        failureRedirect: "/auth/login",
        prompt: "none",
        // Logging in starts a new session. Bring the old one's redirectTo
        // and joinGuild along.
        keepSessionInfo: true,
        scope
    });

router.get("/login/joinGuild", (req, res, next) => {
    req.session.joinGuild = true;
    discordLogin([OAuth2Scopes.Identify, OAuth2Scopes.GuildsJoin])(
        req,
        res,
        next
    );
});

router.get(
    "/login/callback",
    (req, res, next) => {
        // No code means an ordinary login is starting, or someone cancelled on
        // Discord. Forget any earlier login that asked to join the server.
        if (!req.query.code) req.session.joinGuild = false;

        discordLogin((req.query.scope as string) || OAuth2Scopes.Identify)(
            req,
            res,
            next
        );
    },

    async (req, res, next) => {
        // passport.authenticate above only calls this handler after a
        // successful login, so this redirect shouldn't run.
        if (!req.user) return res.redirect("/auth/login");

        const user: delUser | null = await global.db
            .collection<delUser>("users")
            .findOne({ _id: req.user.id });

        const { scopes } = (await (
            await fetch(DAPI + Routes.oauth2CurrentAuthorization(), {
                headers: { authorization: `Bearer ${req.user.accessToken}` }
            })
        ).json()) as { scopes: OAuth2Scopes[] };

        const fields = {
            auth: {
                accessToken: req.user.accessToken,
                refreshToken: req.user.refreshToken,
                expires: Date.now() + req.user.expires_in * 1000,
                scopes
            },
            ...discordIdentity(req.user.id, req.user),
            locale: req.user.locale,
            flags: req.user.flags
        };

        if (!user) {
            await global.db
                .collection<delUser>("users")
                .insertOne(newUserRecord({ _id: req.user.id, ...fields }));
        } else {
            await global.db.collection("users").updateOne(
                { _id: req.user.id },
                {
                    // For mods, also stamp staffTracking.lastLogin. The dotted
                    // key is Mongo dot-path syntax, so only that nested field
                    // is set.
                    $set: {
                        ...fields,
                        ...(user.rank.mod === true
                            ? { "staffTracking.lastLogin": Date.now() }
                            : {})
                    }
                }
            );
        }

        await userCache.update(req.user.id);

        if (req.session.joinGuild && req.session.joinGuild === true) {
            req.session.joinGuild = false;
            try {
                await discord.bot.rest.put(
                    Routes.guildMember(settings.guild.main, req.user.id),
                    {
                        body: {
                            access_token: req.user.accessToken
                        } satisfies RESTPutAPIGuildMemberJSONBody
                    }
                );
            } catch (error) {
                console.error(error);
                if (
                    error instanceof DiscordAPIError &&
                    error.code === 403 &&
                    !req.user.impersonator
                ) {
                    return renderStatus(
                        res,
                        403,
                        res.__("common.error.notMember")
                    );
                }
                return next(error);
            }
        }

        res.redirect(req.session.redirectTo || "/");
    }
);

router.get("/logout", async (req, res, next) => {
    if (req.user && !req.user.impersonator) {
        req.session.logoutJust = true;
        if (req.user.db.rank.admin) await tokenManager.tokenReset(req.user.id);

        req.logout((err) => {
            if (err) {
                return next(err);
            }
            res.redirect(req.session.redirectTo || "/");
        });
    } else if (req.user?.impersonator) {
        // An admin ending a /staff/mask session: switch back to their own ID.
        req.user.id = req.user.impersonator;
        req.user.impersonator = undefined;
        res.redirect("/");
    } else {
        // Not logged in (an old tab, or logout clicked twice).
        res.redirect("/");
    }
});

export default router;
