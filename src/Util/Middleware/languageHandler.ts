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
import settings from "../../../settings.json" with { type: "json" };

export default (req: Request, res: Response, next: () => void) => {
    if (
        req.params.lang &&
        settings.website.locales.all.includes(req.params.lang)
    ) {
        if (req.query.localeLayout && req.query.setLang !== "t") {
            req.session.disableRTL = req.query.localeLayout === "ltr";
        } else if (
            req.query.setLang !== "t" &&
            req.session.delLang &&
            req.params.lang !== req.session.delLang
        ) {
            return res.redirect(
                307,
                req.originalUrl.replace(req.params.lang, req.session.delLang)
            );
        } else {
            req.session.delLang = req.params.lang;
        }

        req.setLocale(req.params.lang);
        next();
    } else {
        const lang = req.session.delLang || settings.website.locales.default;
        res.redirect(307, `/${lang}${req.originalUrl}`);
    }
};
