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

// The accent colours a page sets for assets/Sass/components/_accent.scss.

import color from "color";
import { getForeground } from "../common/format.ts";
import { DEFAULT_PREFERENCES } from "../users/userRecords.ts";

type Preferences = Partial<
    Pick<delUser["preferences"], "defaultColour" | "defaultForegroundColour">
>;

/** `value` as a hex colour, or undefined if it isn't a colour. */
function hex(value: string | undefined): string | undefined {
    try {
        return value ? color(value).hex() : undefined;
    } catch {
        return undefined;
    }
}

const DEFAULT_ACCENT = hex(DEFAULT_PREFERENCES.defaultColour)!;
const DEFAULT_INVERT = hex(DEFAULT_PREFERENCES.defaultForegroundColour)!;

/**
 * The CSS that sets a page's accents, or "" when they're the defaults that
 * the stylesheet already has.
 *
 * @param preferences the visitor's, if they're logged in
 * @param bot the bot whose page this is, if it's a bot's page
 */
export function accentStyle(
    preferences?: Preferences,
    bot?: { theme?: Partial<delBot["theme"]> }
): string {
    const variables: string[] = [];

    const accent = hex(preferences?.defaultColour) ?? DEFAULT_ACCENT;
    const invert = hex(preferences?.defaultForegroundColour) ?? DEFAULT_INVERT;
    if (accent !== DEFAULT_ACCENT || invert !== DEFAULT_INVERT)
        variables.push(
            `--delovr-accent:${accent}`,
            `--delovr-accent-invert:${invert}`,
            `--delovr-accent-hover:${color(accent).darken(0.1).hex()}`
        );

    const botAccent = bot?.theme?.useCustomColour && hex(bot.theme.colour);
    if (botAccent)
        variables.push(
            `--delovr-page-accent:${botAccent}`,
            `--delovr-page-accent-invert:${getForeground(botAccent)}`
        );

    return variables.length ? `:root{${variables.join(";")}}` : "";
}
