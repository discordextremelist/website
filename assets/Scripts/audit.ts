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

import { byId, onClick, show } from "./lib/dom.ts";

onClick("[data-toggle]", ({ dataset }) => {
    const log = byId(dataset.toggle!);
    show(log, log.classList.contains("starts-hidden"));
});

const type = byId<HTMLSelectElement>("form_auditType");
type.addEventListener("change", () => {
    const url = new URL(location.href);
    url.searchParams.set("t", type.value);
    location.href = url.href;
});
