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

/**
 * Ask before leaving the page with changes to `form` that haven't been saved.
 * Submitting it, or calling the function this returns, stops that.
 */
export function guardUnsaved(form: HTMLFormElement) {
    let changed = false;
    const markChanged = () => (changed = true);
    form.addEventListener("input", markChanged);
    form.addEventListener("change", markChanged);

    const warn = (event: BeforeUnloadEvent) => {
        if (changed) event.preventDefault();
    };
    window.addEventListener("beforeunload", warn);

    const stop = () => window.removeEventListener("beforeunload", warn);
    form.addEventListener("submit", stop);
    return stop;
}
