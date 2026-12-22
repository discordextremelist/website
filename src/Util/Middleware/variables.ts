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

import color from "color";
import settings from "../../../settings.json" with { type: "json" };
import pkg from "../../../package.json" with { type: "json" };
import * as announcementCache from "../Services/cache/announcementCaching.ts";
import { userCache } from "../Services/cache/caches.ts";
import * as banList from "../Services/access/banned.ts";
import { URLSearchParams } from "url";
import { themes } from "../../../@types/enums.ts";
import { UAParser } from "ua-parser-js";

/** What each theme sets for the views. */
const THEME_LOCALS: Record<themes, Record<string, string>> = {
    [themes.black]: {
        preferredTheme: "black",
        siteThemeColour: "#0e0e0e",
        siteThemeColourDarker: "#000000",
        monacoTheme: "vs-dark"
    },
    [themes.dark]: {
        preferredTheme: "dark",
        siteThemeColour: "#131313",
        siteThemeColourDarker: "#131313",
        monacoTheme: "vs-dark"
    },
    [themes.light]: {
        preferredTheme: "light",
        siteThemeColour: "#ECECEC",
        siteThemeColourDarker: "#ECECEC",
        monacoTheme: "vs-light"
    }
};

/** URLs that aren't pages, so logging in never goes back to them. */
const NOT_PAGES = [
    "/audio/",
    "/auth/",
    "/css/",
    "/fonts/",
    "/img/",
    "/js/",
    "/favicon.ico"
];

export const variables = async (
    req: Request,
    res: Response,
    next: (err?: unknown) => void
) => {
    if (req.query.setLang || req.query.localeLayout) {
        let params = new URLSearchParams(
            req.query as { setLang?: "t"; localeLayout?: "rtl" | "ltr" }
        );
        params.delete("setLang");
        params.delete("localeLayout");

        return res.redirect(
            req.baseUrl +
                (req.path === "/" ? "" : req.path) +
                (params.toString() && `?${params}`)
        );
    }

    res.locals.requestedAt = Date.now();
    res.locals.cssVersion = pkg.version;

    res.locals.linkPrefix = `/${
        req.locale || settings.website.locales.default
    }`;

    res.locals.defaultLang = settings.website.locales.default;
    res.locals.baseURL = settings.website.url;
    res.locals.dev = settings.website.dev;
    res.locals.announcement = announcementCache.getAnnouncement();

    res.locals.announcement.default = [
        "#3273dc",
        "#3298dc",
        "#0dbf04",
        "#f24405",
        "#cd0930",
        "preferred"
    ];

    if (!NOT_PAGES.some((path) => req.originalUrl.includes(path)))
        req.session.redirectTo = req.originalUrl;

    res.locals.del = {
        version: pkg.version,
        node: "Unavailable"
    };

    res.locals.colour = color;
    res.locals.premidPageInfo = "";
    res.locals.hideLogin = false;

    const rtlLanguage = settings.website.locales.isRTL.includes(req.locale);
    res.locals.htmlDir =
        req.session.disableRTL !== true && rtlLanguage ? "rtl" : "ltr";
    req.session.rtlLanguage = rtlLanguage;

    res.locals.pageType = {
        server: false,
        bot: false,
        template: false,
        user: false
    };

    res.locals.socialMedia = {
        twitter: "https://x.com/@ExtremeList",
        github: "https://github.com/discordextremelist",
        patreon: "https://www.patreon.com/discordextremelist"
    };

    res.locals.discordServer = "https://discord.gg/WeCer3J";

    let useragent = new UAParser(
        req.headers["user-agent"] ||
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.3.1 Safari/605.1.15"
    );

    res.locals.mobile = false;
    res.locals.phone = false;
    res.locals.tablet = false;

    try {
        const deviceType = useragent.getDevice().type;

        if (deviceType === "tablet") {
            res.locals.mobile = true;
            res.locals.tablet = true;
        } else if (deviceType === "mobile") {
            res.locals.mobile = true;
            res.locals.phone = true;
        }
    } catch (e) {
        console.error("UA parsing failed, defaulting to desktop mode: ", e);
    }

    let theme = req.user?.db?.preferences?.theme;

    if (req.query.theme) theme = themes[req.query.theme as keyof typeof themes];

    Object.assign(
        res.locals,
        THEME_LOCALS[theme as themes] ?? THEME_LOCALS[themes.black]
    );

    if (req.user) {
        const user = await userCache.find(req.user.id);

        if (user) {
            req.user.db = user;
        } else {
            // The session's user record is gone (for example the account was
            // deleted while it was logged in). Log the session out and carry
            // on as a guest, instead of failing every request.
            const logoutError = await new Promise<unknown>((resolve) =>
                req.logout((err) => resolve(err))
            );
            if (logoutError) return next(logoutError);
        }
    }

    // Still logged in with a record (logging out above clears req.user).
    if (req.user) {
        if (
            req.user.db.rank.mod === true &&
            req.url !== "/profile/game/snakes"
        ) {
            await global.db.collection("users").updateOne(
                { _id: req.user.id },
                {
                    $set: {
                        "staffTracking.lastAccessed.time": Date.now(),
                        "staffTracking.lastAccessed.page": req.originalUrl
                    }
                }
            );
        }

        const isBanned = await banList.check(req.user.id);
        if (isBanned) return res.status(403).render("banned", { req });
    }

    // Nothing sets req.attached before this, so create it here for the *Exists
    // checks to fill in.
    if (typeof req.attached === "undefined") {
        req.attached = {};
    }

    req.session.logoutJust === true
        ? (req.session.logoutJustCont = true)
        : (req.session.logoutJustCont = false);
    req.session.logoutJust = false;

    const preferences = req.user?.db.preferences;
    res.locals.defaultColour = preferences?.defaultColour || "#BA2EFF";
    res.locals.foreground = preferences?.defaultForegroundColour || "#ffffff";

    res.setHeader(
        "Content-Security-Policy",
        "default-src 'self' 'unsafe-inline' 'unsafe-eval' github.githubassets.com gist.github.com status.discordextremelist.xyz cdn.jsdelivr.net cdnjs.cloudflare.com static.cloudflareinsights.com browser.sentry-cdn.com js.sentry-cdn.com *.sentry.io fonts.googleapis.com fonts.gstatic.com stats.g.doubleclick.net discord.com discordapp.com discordapp.net data:; " +
            "img-src * data:; " +
            "worker-src 'self' blob:; " +
            "frame-src * data:; " +
            "media-src *; " +
            "object-src 'none'; " +
            "font-src 'self' fonts.gstatic.com cdnjs.cloudflare.com; " +
            "connect-src 'self' discord.com discordapp.com discordapp.net *.sentry.io api.github.com; " +
            "form-action 'self';"
    );

    next();
};
