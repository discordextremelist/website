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

// The form for submitting or editing a listing: components/form/listing.

import { all, byId, show } from "./dom.ts";
import { setUpEditors } from "./editors.ts";
import { postJSON } from "./http.ts";
import { guardUnsaved } from "./unsaved.ts";

type Reply = { error: boolean; errors: string[]; id?: string };

/** Show `errors` above the form, or hide the ones there if there are none. */
export function showErrors(...errors: string[]) {
    show(byId("errors"), errors.length > 0);
    // Some have links in them.
    byId("errorList").innerHTML = errors
        .map((error) => `<li>${HtmlSanitizer.SanitizeHtml(error)}</li>`)
        .join("");
    if (errors.length) scroll(0, 0);
}

/**
 * What a form's fields hold, by their names, leaving out any that are
 * read-only. Checkboxes are true or false.
 */
function valuesOf(form: HTMLFormElement) {
    const values: Record<string, string | boolean> = {};
    const fields = all<
        HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >("[name]:not([readonly])", form);
    for (const field of fields)
        values[field.name] =
            field instanceof HTMLInputElement && field.type === "checkbox"
                ? field.checked
                : field.value;
    return values;
}

/** Whether there's already a listing with `id`. */
export async function isListed(id: string): Promise<boolean> {
    const { listings } = byId("form").dataset;
    return (await fetch(`${listings}/${encodeURIComponent(id)}/exists`)).json();
}

/** Send the form as JSON, then go to the listing's page or show the errors. */
export function setUpListingForm() {
    setUpEditors();

    const form = byId<HTMLFormElement>("form");
    const { action, listings, listing } = form.dataset;
    const submitButton = byId("submitButton");
    const cancelButton = byId<HTMLAnchorElement>("cancelButton");
    const cancelURL = cancelButton.getAttribute("href")!;
    const allowLeaving = guardUnsaved(form);

    const setSending = (sending: boolean) => {
        submitButton.classList.toggle("is-loading", sending);
        cancelButton.toggleAttribute("disabled", sending);
        if (sending) cancelButton.removeAttribute("href");
        else cancelButton.href = cancelURL;
    };

    submitButton.addEventListener("click", async () => {
        showErrors();
        setSending(true);
        try {
            const values = valuesOf(form);
            const reply = await postJSON<Reply>(action!, values);
            if (reply.error) {
                showErrors(...reply.errors);
                setSending(false);
                return;
            }
            allowLeaving();
            location.href = `${listings}/${listing ?? reply.id ?? values.id}`;
        } catch (error) {
            setSending(false);
            throw error;
        }
    });
}
