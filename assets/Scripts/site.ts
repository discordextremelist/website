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

// On every page.

import { all, byId, onClick } from "./lib/dom.ts";
import { setUpModals } from "./lib/modals.ts";
import { pageData } from "./lib/pageData.ts";
import { toast } from "./lib/toast.ts";

const { version, node, responseTime, lightTheme, licenceTitle } = pageData.site;

for (const link of all<HTMLLinkElement>("link[data-late-stylesheet]"))
    link.rel = "stylesheet";

/** Show the default avatar instead of a picture that didn't load. */
function useFallback(image: HTMLImageElement) {
    delete image.dataset.fallback;
    image.src = "/img/defaultavatar.webp";
}

document.addEventListener(
    "error",
    ({ target }) => {
        if (target instanceof HTMLImageElement && "fallback" in target.dataset)
            useFallback(target);
    },
    // An image's error event doesn't bubble.
    true
);
// Some will have failed before this script ran.
all<HTMLImageElement>("img[data-fallback]")
    .filter((image) => image.complete && !image.naturalWidth && image.src)
    .forEach(useFallback);

setUpModals();

onClick(".navbar-burger", (burger) => {
    const open = burger.classList.toggle("is-active");
    burger.setAttribute("aria-expanded", String(open));
    byId(burger.dataset.target!).classList.toggle("is-active", open);
});

// On a touch screen the menus open with a tap, not by hovering.
onClick(".navbar-link", (link) =>
    link.nextElementSibling!.classList.toggle("is-hidden-touch")
);

onClick("[data-copy]", async ({ dataset }) => {
    // The chat would cover the message.
    const crates = all("widgetbot-crate");
    for (const crate of crates) crate.style.display = "none";
    setTimeout(() => {
        for (const crate of crates) crate.style.display = "block";
    }, 3000);

    await navigator.clipboard.writeText(dataset.copy!);
    toast("Copied to clipboard", "default");
});

onClick("[data-popup]", (link) => {
    const [width, height] = [350, 600];
    const top = window.outerHeight / 2 + window.screenY - height / 2;
    const left = window.outerWidth / 2 + window.screenX - width / 2;
    open(
        (link as HTMLAnchorElement).href,
        "Invite WidgetBot",
        `popup, width=${width}, height=${height}, top=${top}, left=${left}`
    );
});

// The first click shows the notices. After that it's a link to the licence.
const licence = byId<HTMLAnchorElement>("licenseNotice");
licence.addEventListener(
    "click",
    () => {
        licence.title = licenceTitle;
        byId("generalLicenseInfo").classList.remove("starts-hidden");
        byId("footerBreak").style.display = "none";
        setTimeout(() => {
            licence.href =
                "https://github.com/discordextremelist/website/blob/main/LICENSE";
        }, 500);
    },
    { once: true }
);

if (typeof twemoji !== "undefined") {
    twemoji.parse(document.body, { folder: "svg", ext: ".svg" });

    // The translation link's flag is white, so it needs a black one here.
    const flag = document.querySelector<HTMLImageElement>("#helpUsSpan img");
    if (lightTheme && flag) {
        flag.src =
            "https://cdn.jsdelivr.net/gh/jdecked/twemoji@15.1.0/assets/svg/1f3f4.svg";
        flag.alt = "🏴";
    }
}

/** Have UpUp's service worker show offline.html when there's no connection. */
async function setUpOfflinePage() {
    const workers = navigator.serviceWorker;
    const registration = await workers.register("/upup.min.js");
    const worker =
        registration.installing ?? workers.controller ?? registration.active;
    worker?.postMessage({
        action: "set-settings",
        settings: {
            "service-worker-url": "/upup.min.js",
            "registration-options": {},
            "content-url": "offline.html",
            assets: [
                "/css/del.css",
                "/fonts/fa/css/all.css",
                "/fonts/lexend-deca/lexend-deca-latin.woff2",
                "/fonts/fa/webfonts/fa-duotone-900.woff2"
            ]
        }
    });
}
// Browsers only have service workers on secure pages, and can refuse them.
if ("serviceWorker" in navigator) setUpOfflinePage().catch(() => {});

console.log(
    `%cSTOP! DELLYTIME%c\n\nDEBUG INFORMATION:\n%cVersion/Channel: ${version}\nNode: ${node}\nResponse time: ${responseTime}ms\n\nUser-Agent: ${navigator.userAgent}`,
    "color: red; font-size: xx-large; background-color: #000; padding: 10px; border-radius: 5px;",
    "color: yellow; font-size: medium;",
    "font-size: x-small;"
);
