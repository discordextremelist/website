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

import { byId } from "./lib/dom.ts";
import { pageData } from "./lib/pageData.ts";

// An easter egg: click the bots heading three times.

let clicks = 0;
document.getElementById("seizureMode")?.addEventListener("click", () => {
    if (++clicks === 3) seizureMode();
});

function seizureMode() {
    alert(pageData.home!.seizureWarning);

    const body = byId("siteContent");
    const hero = document.querySelector<HTMLElement>(".hero")!;
    const song = Math.random() < 0.1 ? "nyan" : "rick";

    body.style.fontFamily = "Comic Sans MS";
    hero.querySelector(".title")!.textContent = "Discord Seizure List:tm:!";
    hero.querySelector(".subtitle")!.textContent =
        "Discord's unbiased list, giving people seizures all across the world!";
    byId<HTMLImageElement>("delLogo").src = "/img/logo-seizuremode.png";
    new Audio(`/audio/${song}.mp3`).play();

    const setColours = (bodyColour: string, heroColour: string) => {
        body.style.backgroundColor = bodyColour;
        hero.style.backgroundColor = heroColour;
    };
    setInterval(() => {
        setColours("#ff1493", "#ffffff");
        setTimeout(setColours, 20, "#ffffff", "#ff1493");
    }, 100);
}
