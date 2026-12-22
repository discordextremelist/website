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

// The libraries pages load with their own script tags.

type ToastOptions = {
    message: string;
    type: string;
    position: string;
    duration: number;
    opacity: number;
    animate: { in: string; out: string };
};

/** @see https://microsoft.github.io/monaco-editor/ */
type CodeEditor = {
    getValue(): string;
    onDidChangeModelContent(listener: () => void): void;
};

interface Window {
    MonacoEnvironment?: { getWorkerUrl(): string };
}

declare const bulmaToast: { toast(options: ToastOptions): void };
declare const HtmlSanitizer: { SanitizeHtml(html: string): string };
declare const monaco: {
    editor: {
        create(
            element: HTMLElement,
            options: { value: string; language?: string; theme: string }
        ): CodeEditor;
    };
};
declare const twemoji: {
    parse(element: Element, options: { folder: string; ext: string }): void;
};
declare const Sentry: {
    onLoad(callback: () => void): void;
    init(options: object): void;
    replayIntegration(): object;
};
declare class Crate {
    constructor(options: object);
    notify(notification: object): void;
}
