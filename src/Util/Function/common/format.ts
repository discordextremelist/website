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

// Formatting for text shown on pages and in Discord messages.

import type { APIUser } from "discord.js";
import type { Response } from "express";
// this seems stupid but apparently it should work
import { createRequire } from "module";

export const escapeFormatting = (text: string) => {
    const unescaped = text.replace(/\\([*_`~\\])/g, "$1");
    return unescaped.replace(/([*_`~\\])/g, "\\$1");
};
const require = createRequire(import.meta.url);

export function getForeground(inputColour: string) {
    const colour =
        inputColour.charAt(0) === "#"
            ? inputColour.substring(1, 7)
            : inputColour;
    const R = parseInt(colour.substring(0, 2), 16);
    const G = parseInt(colour.substring(2, 4), 16);
    const B = parseInt(colour.substring(4, 6), 16);
    const uiColours = [R / 255, G / 255, B / 255];
    const c = uiColours.map((col) => {
        if (col <= 0.03928) {
            return col / 12.92;
        }
        return Math.pow((col + 0.055) / 1.055, 2.4);
    });
    const L = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
    return L > 0.179 ? "#000000" : "#FFFFFF";
}

/** How many whole days ago `time` was, in milliseconds since 1970. */
export const daysSince = (time: number) =>
    Math.trunc(
        Temporal.Now.instant()
            .since(Temporal.Instant.fromEpochMilliseconds(time))
            .total("days")
    );

export function parseDate(
    __: Response["__"],
    locale: string,
    rawDate: number
): string {
    if (rawDate === 0) return "???";

    const date = new Date(rawDate);
    const dateFormat = require(
        `../../../../node_modules/del-i18n/website/${locale}.json`
    );
    const pad = (value: number) => (value <= 9 ? `0${value}` : value);
    const hour = date.getUTCHours();
    const fields = {
        minutes: pad(date.getUTCMinutes()),
        dateInMonth: date.getUTCDate(),
        monthNumber: date.getUTCMonth() + 1,
        year: date.getUTCFullYear()
    };

    if (dateFormat["common.dateFormat"].includes("{{amPM}}"))
        return __("common.dateFormat", {
            ...fields,
            hours: hour % 12 || 12,
            amPM: __(
                hour >= 12 ? "common.dateFormat.pm" : "common.dateFormat.am"
            )
        });

    return __("common.dateFormat", { ...fields, hours: pad(hour) });
}

export function grabFullUser(user: authUser | APIUser) {
    if (user.discriminator != "0") {
        return user.username + "#" + user.discriminator;
    } else {
        return "@" + user.username;
    }
}
