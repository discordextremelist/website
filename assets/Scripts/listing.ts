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

// A bot's, server's or template's own page.

import { all, byId, onClick } from "./lib/dom.ts";
import { getJSON, postJSON } from "./lib/http.ts";
import { closeModal } from "./lib/modals.ts";
import { pageData } from "./lib/pageData.ts";
import { toast } from "./lib/toast.ts";

const DISCORD = "https://discord.com/api/v10";

/** Reporting a listing: pick a reason, then add more about it. */
function setUpReport(modal: HTMLElement) {
    const title = byId("reportModalTitle");
    const details = byId<HTMLTextAreaElement>("report_additionalInfo");
    const reportButton = byId("doReportButton");
    const firstTitle = title.textContent;
    let reason: string;

    const goTo = (step: "reason" | "details") => {
        for (const part of all("[data-report-step]", modal))
            part.classList.toggle(
                "is-hidden",
                part.dataset.reportStep !== step
            );
    };
    const reset = () => {
        goTo("reason");
        title.textContent = firstTitle;
        details.value = "";
    };

    onClick("[data-report-reason]", (button) => {
        reason = button.dataset.reportReason!;
        title.textContent = button.textContent!.trim();
        goTo("details");
    });
    byId("resetReportButton").addEventListener("click", reset);

    reportButton.addEventListener("click", async () => {
        reportButton.classList.add("is-loading");
        try {
            const { error, message } = await postJSON<{
                error: boolean;
                message: string;
            }>(modal.dataset.reportUrl!, {
                reason,
                additionalInfo: details.value
            });
            closeModal(modal);
            reset();
            toast(message, error ? "danger" : "success");
        } finally {
            reportButton.classList.remove("is-loading");
        }
    });
}

const report = document.querySelector<HTMLElement>("[data-report-url]");
if (report) setUpReport(report);

// The tabs on a template's page.
for (const tabs of all(".tabs")) {
    const buttons = all("li", tabs);
    const panes = all(".tab-content", tabs.nextElementSibling!);
    buttons.forEach((button, opened) =>
        button.addEventListener("click", () => {
            for (const list of [buttons, panes])
                list.forEach((element, index) =>
                    element.classList.toggle("is-active", index === opened)
                );
        })
    );
}

// The lists under the template's columns, on a phone.
onClick("[data-collapse]", (heading) => {
    const closed = byId(heading.dataset.collapse!).classList.toggle(
        "is-hidden-mobile"
    );
    const arrow = heading.querySelector(".dropdown-arrow")!;
    arrow.classList.toggle("fa-chevron-left", closed);
    arrow.classList.toggle("fa-chevron-down", !closed);
});

/** Set an element's text, if the page has it. */
function setText(id: string, text: string) {
    const element = document.getElementById(id);
    if (element) element.textContent = text;
}

// Show what Discord has now, as what's saved can be out of date.
const { server, template } = pageData;
if (server) {
    const invite = await getJSON<{
        guild?: { name: string };
        approximate_member_count: number;
        approximate_presence_count: number;
    }>(`${DISCORD}/invites/${server.inviteCode}?with_counts=true`);
    if (invite.guild) {
        const format = (count: number) => count.toLocaleString(server.locale);
        setText("serverName", invite.guild.name);
        setText("members", format(invite.approximate_member_count));
        setText("online", format(invite.approximate_presence_count));
    }
}
if (template) {
    const { name, usage_count } = await getJSON<{
        name?: string;
        usage_count: number;
    }>(`${DISCORD}/guilds/templates/${template.id}`);
    if (name) {
        const uses = usage_count.toLocaleString(template.locale);
        setText("templateName", name);
        setText("uses", template.uses.replace("%s", uses));
    }
}
