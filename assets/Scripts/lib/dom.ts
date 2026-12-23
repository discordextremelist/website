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

// Finding and showing elements.

/** The element with `id`, which has to be on the page. */
export function byId<Type extends HTMLElement = HTMLElement>(id: string): Type {
    const element = document.getElementById(id);
    if (!element) throw new Error(`There's no #${id} on this page.`);
    return element as Type;
}

/** The input with `id`, which has to be on the page. */
export const input = (id: string) => byId<HTMLInputElement>(id);

export const all = <Type extends HTMLElement = HTMLElement>(
    selector: string,
    parent: ParentNode = document
) => [...parent.querySelectorAll<Type>(selector)];

/** Show or hide an element that can start hidden. */
export const show = (element: Element, shown: boolean) =>
    element.classList.toggle("starts-hidden", !shown);

/**
 * Listen for clicks on anything matching `selector`, including elements added
 * later. They no longer do what they'd usually do, such as follow a link.
 */
export function onClick(
    selector: string,
    listener: (element: HTMLElement) => void
) {
    document.addEventListener("click", (event) => {
        const element = (event.target as Element).closest<HTMLElement>(
            selector
        );
        if (!element) return;
        event.preventDefault();
        listener(element);
    });
}
