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

// Logging in with Discord, and refreshing the tokens that gives us.

import type { APIUser, RESTPostOAuth2AccessTokenResult } from "discord.js";
import { OAuth2Routes, RouteBases, Routes } from "discord.js";
import OAuth2Strategy from "passport-oauth2";
import type { VerifyCallback } from "passport-oauth2";

import settings from "../../../../settings.json" with { type: "json" };

const { id, secret } = settings.secrets.discord;

/** Discord's reply, or an error with its status and what it said. */
async function readReply<T>(response: Response): Promise<T> {
    if (!response.ok)
        throw new Error(`${response.status} ${await response.text()}`);
    return (await response.json()) as T;
}

/** The Passport strategy named "discord". */
export class DiscordStrategy extends OAuth2Strategy {
    override name = "discord";

    constructor(
        verify: (
            accessToken: string,
            refreshToken: string,
            params: RESTPostOAuth2AccessTokenResult,
            profile: APIUser,
            done: VerifyCallback
        ) => void
    ) {
        super(
            {
                authorizationURL: OAuth2Routes.authorizationURL,
                tokenURL: OAuth2Routes.tokenURL,
                clientID: id,
                clientSecret: secret,
                callbackURL: settings.website.url + settings.website.callback,
                // Only finish a login in the browser that started it, so no
                // one can be sent a link that logs them in as someone else.
                state: true
            },
            verify
        );
    }

    override userProfile(
        accessToken: string,
        done: (err?: unknown, profile?: APIUser) => void
    ) {
        fetch(RouteBases.api + Routes.user(), {
            headers: { authorization: `Bearer ${accessToken}` }
        })
            .then((response) => readReply<APIUser>(response))
            .then((profile) => done(null, profile), done);
    }

    override authorizationParams({ prompt }: { prompt?: string }) {
        return prompt ? { prompt } : {};
    }
}

/** New tokens for the user `refreshToken` belongs to. It only works once. */
export async function refreshAccessToken(refreshToken: string) {
    return readReply<RESTPostOAuth2AccessTokenResult>(
        await fetch(OAuth2Routes.tokenURL, {
            method: "POST",
            body: new URLSearchParams({
                client_id: id,
                client_secret: secret,
                grant_type: "refresh_token",
                refresh_token: refreshToken
            })
        })
    );
}
