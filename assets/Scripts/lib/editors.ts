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

import { all, byId } from "./dom.ts";
import { pageData } from "./pageData.ts";

/** Start the page's code editors. Each one keeps its form field up to date. */
export function setUpEditors() {
    window.MonacoEnvironment = { getWorkerUrl: () => "/js/monaco.js" };

    for (const element of all("[data-editor-for]")) {
        const field = byId<HTMLTextAreaElement>(element.dataset.editorFor!);
        const editor = monaco.editor.create(element, {
            value: field.value,
            language: element.dataset.language,
            theme: pageData.editor!.theme
        });
        editor.onDidChangeModelContent(() => {
            field.value = editor.getValue();
            field.dispatchEvent(new Event("change", { bubbles: true }));
        });
    }
}
