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

// data-modal="name" opens the modal with that class, and data-close-modal
// closes the one it's in. Escape closes any of them.

import { all, onClick } from "./dom.ts";

function setOpen(modal: Element, open: boolean) {
    modal.classList.toggle("is-active", open);
    // Stops the page behind the modal scrolling.
    document.documentElement.classList.toggle("is-clipped", open);
}

export const closeModal = (modal: Element) => setOpen(modal, false);

export function setUpModals() {
    onClick("[data-modal]", ({ dataset }) => {
        const modal = document.getElementsByClassName(dataset.modal!)[0];
        if (modal) setOpen(modal, true);
    });
    onClick("[data-close-modal]", (element) =>
        closeModal(element.closest(".modal")!)
    );
    document.addEventListener("keydown", ({ key }) => {
        if (key === "Escape") all(".modal.is-active").forEach(closeModal);
    });
}
