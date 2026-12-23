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

// Type-checks every template in views/. Each one is turned into the JavaScript
// it runs as, which TypeScript checks against its props in views/types.ts.
// Nothing is written to disk. Usage: pnpm views-check

import { readdirSync, readFileSync } from "fs";
import path from "path";
import { Eta } from "eta";
import ts from "typescript";

const VIEWS = path.resolve("views");
const eta = new Eta({ autoTrim: false, debug: true });

/** What views.ts and Eta give every template. */
const AMBIENT = `
import type { ViewGlobals } from "../src/Util/Function/web/viewGlobals.ts";
import type { Components, Layouts, Pages } from "./types.ts";

type Printable = string | number | null | undefined;

declare global {
    type LayoutProps<Name extends keyof Layouts> = ViewGlobals & Layouts[Name] & { body: string; title?: string };
    type ComponentProps<Name extends keyof Components> = ViewGlobals & Components[Name];
    type PageProps<Name extends keyof Pages> = ViewGlobals & Pages[Name];

    /** The component views/components/\`name\`. */
    function component<Name extends keyof Components>(name: Name, props: Components[Name]): string;
    /** Put this page in \`layout\`, which is also given everything the page was. */
    function layout<Name extends keyof Layouts>(layout: Name, props: Layouts[Name]): void;
    /** What the template prints while \`print\` runs. */
    function capture(print: () => void): string;
    function __print(value: Printable): void;
}
`;

type Template = { file: string; name: string; props: string };

const templates = readdirSync(VIEWS, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".eta"))
    .map((file): Template => {
        const [kind, ...rest] = file.replace(/\.eta$/, "").split(path.sep);
        const name = rest.join("/");
        const props = (
            {
                layouts: `LayoutProps<"/layouts/${name}">`,
                components: `ComponentProps<"${name}">`,
                pages: `PageProps<"${name}">`
            } as Record<string, string>
        )[kind];
        if (!props) throw new Error(`views/${file} isn't in a known folder.`);
        return { file, name, props };
    });

/** The JavaScript a template runs, with everything on its original line. */
function toJavaScript({ file, props }: Template): string {
    let line = 1;
    let code = `/** @param {${props}} it */ export default (it) => {`;
    for (const block of eta.parse(
        readFileSync(path.join(VIEWS, file), "utf8")
    )) {
        if (typeof block === "string") continue;
        const start = block.lineNo ?? line;
        code += "\n".repeat(Math.max(0, start - line));
        line = Math.max(line, start);
        code += block.t === "e" ? `${block.val};` : `__print(${block.val});`;
        line += block.val.split("\n").length - 1;
    }
    return `${code}\n};`;
}

const generated = new Map(
    templates.map((template) => [
        path.join(VIEWS, `${template.file}.js`),
        toJavaScript(template)
    ])
);
generated.set(path.join(VIEWS, "ambient.d.ts"), AMBIENT);

const config = ts.getParsedCommandLineOfConfigFile(
    "tsconfig.json",
    {
        noEmit: true,
        declaration: false,
        emitDeclarationOnly: false,
        allowJs: true,
        checkJs: true
    },
    { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => process.exit(1) }
)!;
const host = ts.createCompilerHost(config.options);
const { fileExists, readFile, getSourceFile } = host;
host.fileExists = (file) => generated.has(file) || fileExists(file);
host.readFile = (file) => generated.get(file) ?? readFile(file);
host.getSourceFile = (file, options, ...rest) => {
    const code = generated.get(file);
    return code === undefined
        ? getSourceFile(file, options, ...rest)
        : ts.createSourceFile(file, code, options);
};

const program = ts.createProgram(
    [
        ...generated.keys(),
        // The site's own global types, such as delBot.
        ...config.fileNames.filter((file) => file.endsWith(".d.ts"))
    ],
    config.options,
    host
);

let errors = 0;
const report = (where: string, message: string) => {
    errors++;
    console.error(`${where} ${message}`);
};

for (const file of generated.keys()) {
    const source = program.getSourceFile(file)!;
    for (const { start, messageText } of [
        ...program.getSyntacticDiagnostics(source),
        ...program.getSemanticDiagnostics(source)
    ]) {
        const { line } = source.getLineAndCharacterOfPosition(start ?? 0);
        report(
            `${path.relative("", file).replace(/\.js$/, "")}:${line + 1}`,
            ts.flattenDiagnosticMessageText(messageText, "\n")
        );
    }
}

// Props for a template that doesn't exist would fail only when it's rendered.
const types = program.getSourceFile(path.join(VIEWS, "types.ts"))!;
const checker = program.getTypeChecker();
const exported = checker.getExportsOfModule(
    checker.getSymbolAtLocation(types)!
);
for (const [type, folder] of [
    ["Components", "components"],
    ["Pages", "pages"]
]) {
    const symbol = exported.find(({ name }) => name === type)!;
    for (const { name } of checker
        .getDeclaredTypeOfSymbol(symbol)
        .getProperties())
        if (!generated.has(path.join(VIEWS, folder, `${name}.eta.js`)))
            report(
                "views/types.ts",
                `has props for views/${folder}/${name}.eta, which doesn't exist.`
            );
}

if (errors) {
    console.error(`\n${errors} errors in the templates.`);
    process.exit(1);
}
console.log(`${templates.length} templates are fine.`);
