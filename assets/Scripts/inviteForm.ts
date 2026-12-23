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

// The server and template forms. When submitting one, its invite or template
// code is checked with Discord.

import { byId, input } from "./lib/dom.ts";
import { getJSON } from "./lib/http.ts";
import { isListed, setUpListingForm, showErrors } from "./lib/listingForm.ts";
import { pageData } from "./lib/pageData.ts";
import type { PageData } from "./lib/pageDataTypes.d.ts";

type Found = {
    id: string;
    name: string;
    description?: string | null;
    expires?: boolean;
};

const DISCORD = "https://discord.com/api/v10";

const KINDS = {
    server: {
        site: "discord.gg",
        maxLength: 32,
        async find(code: string): Promise<Found | undefined> {
            const { guild, expires_at } = await getJSON<{
                guild?: {
                    id: string;
                    name: string;
                    description?: string | null;
                    welcome_screen?: { description?: string | null };
                };
                expires_at?: string | null;
            }>(`${DISCORD}/invites/${code}?with_expiration=true`);
            if (!guild) return;
            return {
                id: guild.id,
                name: guild.name,
                description:
                    guild.description || guild.welcome_screen?.description,
                expires: !!expires_at
            };
        }
    },
    template: {
        site: "discord.new",
        maxLength: 2000,
        async find(code: string): Promise<Found | undefined> {
            const template = await getJSON<{
                name?: string;
                description?: string | null;
            }>(`${DISCORD}/guilds/templates/${code}`);
            const { name, description } = template;
            if (name) return { id: code, name, description };
        }
    }
};

setUpListingForm();

// Take the start of a pasted link off, as it's shown before the field.
const code = document.querySelector<HTMLInputElement>("[data-strip]")!;
code.addEventListener("paste", () =>
    setTimeout(() => {
        code.value = code.value.replace(code.dataset.strip!, "");
    })
);

function checkCode({ kind, messages }: PageData["inviteForm"]) {
    const { site, maxLength, find } = KINDS[kind];

    code.addEventListener("change", async () => {
        const { value } = code;
        const name = byId("codeName");
        if (!value) return void (name.textContent = "");
        if (value.includes(" ")) return showErrors(messages.invalid);
        if (value.length > maxLength) return showErrors(messages.tooLong);
        if (value.includes(site)) return showErrors(messages.isLink);
        showErrors();

        const found = await find(encodeURIComponent(value));
        if (!found) return;
        name.textContent = found.name;
        if (found.expires) return showErrors(messages.expires!);
        if (await isListed(found.id)) return showErrors(messages.conflict);

        const shortDescription = input("form_shortDescription");
        if (!shortDescription.value && found.description)
            shortDescription.value = found.description;
    });
}

if (pageData.inviteForm) checkCode(pageData.inviteForm);
