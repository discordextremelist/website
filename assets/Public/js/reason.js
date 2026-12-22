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
import { all, byId, input, onClick, show } from "./lib/dom.js";
onClick("#typeButtons button", (chosen) => {
    for (const button of all("#typeButtons button"))
        button.classList.toggle("is-default", button === chosen);
    const { type, reason } = chosen.dataset;
    show(byId("reasonInput"), true);
    if (reason)
        input("reason").value = reason;
    input("type").value = type;
});
