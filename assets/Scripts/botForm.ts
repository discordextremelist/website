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

import { byId, input, show } from "./lib/dom.ts";
import { getJSON } from "./lib/http.ts";
import { isListed, setUpListingForm, showErrors } from "./lib/listingForm.ts";
import { pageData } from "./lib/pageData.ts";

/** @see https://discord.com/developers/docs/resources/application */
type Application = {
    id?: string;
    name: string;
    description?: string;
    bot_public?: boolean;
    privacy_policy_url?: string;
    custom_install_url?: string;
    install_params?: { scopes: string[]; permissions: string };
    tags?: string[];
};

const { bot, tags, messages } = pageData.botForm!;

setUpListingForm();

const id = input("id");
const clientID = input("clientID");
const isBot = input("bot");
const hasCommands = input("slashcommands");

/** Bots older than this have a client ID that isn't their own ID. */
const FIRST_SAME_ID = 234395307759108106n;

function checkClientID() {
    const isOld =
        isBot.checked &&
        /^\d+$/.test(id.value) &&
        BigInt(id.value) > 0n &&
        BigInt(id.value) < FIRST_SAME_ID;
    show(byId("clientIDBlock"), isOld);
    byId("idText").textContent = isOld ? messages.id : messages.clientID;
    const details = document.getElementById("idDetails");
    if (details)
        details.textContent = isOld
            ? messages.idDetails
            : messages.clientIDDetails;
}

for (const scope of [isBot, hasCommands])
    scope.addEventListener("change", () => {
        checkClientID();
        show(byId("prefixBlock"), isBot.checked || !hasCommands.checked);
    });
checkClientID();

const customColour = input("form_customColourSwitch");
const autoAccent = document.getElementById("form_useAutoAccentSwitch");

customColour.addEventListener("change", () => {
    show(byId("customColor"), customColour.checked);
    if (autoAccent instanceof HTMLInputElement)
        autoAccent.disabled = customColour.checked;
});

/** Fill in what's empty with what Discord knows about the application. */
async function fillFrom(applicationID: string) {
    const app = await getJSON<Application>(
        `https://discord.com/api/v10/applications/${applicationID}/rpc`
    );
    if (!app.id) return;
    byId("appName").textContent = app.name;

    if (app.bot_public === false) return showErrors(messages.notPublic);
    if (isBot.checked && app.bot_public === undefined)
        return showErrors(messages.noBot);

    const fill = (field: string, value?: string) => {
        const element = input(field);
        if (value && !element.value) element.value = value;
    };
    fill("form_shortDescription", app.description);
    fill("form_privacyPolicy", app.privacy_policy_url);

    if (app.install_params) {
        const { scopes, permissions } = app.install_params;
        if (scopes.includes("bot")) isBot.checked = true;
        if (scopes.includes("applications.commands"))
            hasCommands.checked = true;
        fill(
            "form_invite",
            `https://discord.com/api/oauth2/authorize?client_id=${applicationID}&scope=${scopes.join("+")}` +
                (permissions === "0" ? "" : `&permissions=${permissions}`)
        );
    } else fill("form_invite", app.custom_install_url);

    for (const tag of app.tags ?? []) {
        const id = tag.toLowerCase();
        if (tags.includes(id)) input(id).checked = true;
    }
}

const isInvalid = (value: string) => value.includes(" ") || isNaN(+value);

if (!bot) {
    id.addEventListener("change", async () => {
        checkClientID();
        if (!id.value) byId("appName").textContent = "";
        else if (isInvalid(id.value)) showErrors(messages.invalidID);
        else if (id.value.length > 32) showErrors(messages.idTooLong);
        else if (await isListed(id.value)) showErrors(messages.conflict);
        else {
            showErrors();
            await fillFrom(id.value);
        }
    });

    clientID.addEventListener("change", async () => {
        if (isInvalid(clientID.value)) showErrors(messages.invalidClientID);
        else if (clientID.value.length > 32)
            showErrors(messages.clientIDTooLong);
        else {
            showErrors();
            await fillFrom(clientID.value);
        }
    });
}

autoAccent?.addEventListener("change", async () => {
    const { checked } = autoAccent as HTMLInputElement;
    customColour.disabled = checked;
    if (checked) {
        const { color } = await getJSON<{ color: string }>(
            `/bots/${bot}/accent_color`
        );
        input("form_colour").value = color;
    }
    show(byId("customColor"), checked);
});
