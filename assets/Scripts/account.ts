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

// Deleting an account, and asking for a copy of its data.

import { byId, input, onClick } from "./lib/dom.ts";

const username = document.getElementById("typedUsername");
if (username instanceof HTMLInputElement) {
    // It has to be typed out, once they've had time to read the warning.
    for (const event of ["paste", "drop"])
        username.addEventListener(event, (event) => event.preventDefault());

    onClick('[data-modal="deleteModal"]', () =>
        setTimeout(() => {
            username.disabled = false;
            username.placeholder = username.dataset.username!;
            input("submitButton").disabled = false;
        }, 5000)
    );
}

// The link opens in a new tab. It can only be used once a day.
const dataRequest = document.getElementById("dataRequest");
dataRequest?.addEventListener("click", () => {
    const requested = byId<HTMLTemplateElement>("dataRequested").content;
    // Replacing the link now would stop it opening.
    setTimeout(() => dataRequest.replaceWith(requested.cloneNode(true)));
});
