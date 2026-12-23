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

import { all, byId, input, show } from "./lib/dom.ts";
import { postJSON } from "./lib/http.ts";
import { pageData } from "./lib/pageData.ts";

type Reply = { data: { pages?: string[][] } };

const { url, query, noResults } = pageData.search!;
const box = input("searchInput");
const notice = byId("noticeMsg");
const loader = byId("loader");
const results = byId("renderingDiv");

async function search() {
    results.innerHTML = "";
    show(notice, false);
    show(loader, true);

    if (
        box.value.toLowerCase() ===
        "developers developers developers developers"
    ) {
        document.body.innerHTML =
            '<iframe width="100%" height="100%" src="https://www.youtube.com/embed/KMU0tzLwhbE?controls=0&autoplay=1" frameborder="0" allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture" allowfullscreen></iframe>';
        return;
    }

    const { data } = await postJSON<Reply>(url, {
        query: box.value,
        only: all("#searchKinds input:checked").map(({ id }) => id)
    });
    show(loader, false);

    const cards = data.pages?.[0];
    if (cards) results.innerHTML = cards.join("");
    else {
        notice.textContent = noResults;
        show(notice, true);
    }
}

box.addEventListener("keyup", ({ key }) => {
    if (key === "Enter") search();
});

if (query) {
    box.value = query;
    search();
}
