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

import { byId, show } from "./lib/dom.ts";
import { getJSON, postJSON } from "./lib/http.ts";

const SCORES = "/users/profile/game/snakes";
const GRID = 16;
/** How long the snake is before it's eaten anything. */
const LENGTH = 4;

type Position = { x: number; y: number };

const directions: Record<string, Position> = {
    ArrowUp: { x: 0, y: -GRID },
    ArrowDown: { x: 0, y: GRID },
    ArrowLeft: { x: -GRID, y: 0 },
    ArrowRight: { x: GRID, y: 0 }
};
const keys: Record<string, string> = {
    w: "ArrowUp",
    s: "ArrowDown",
    a: "ArrowLeft",
    d: "ArrowRight"
};

function play(canvas: HTMLCanvasElement) {
    const context = canvas.getContext("2d")!;
    // Only there for people who are logged in, whose scores are saved.
    const highScore = document.getElementById("highScore");

    const random = () => Math.floor(Math.random() * 25) * GRID;
    let head: Position = { x: 160, y: 160 };
    let direction = directions.ArrowRight;
    let cells: Position[] = [];
    let length = LENGTH;
    let apple: Position = { x: 320, y: 320 };
    let turned = false;
    let frames = 0;

    const showScore = () => {
        byId("score").textContent = String(length - LENGTH);
    };
    const flash = (className: string) => {
        canvas.className = className;
        setTimeout(() => (canvas.className = "snakeNormal"), 350);
    };
    const isAt = (a: Position, b: Position) => a.x === b.x && a.y === b.y;
    const draw = ({ x, y }: Position) =>
        context.fillRect(x, y, GRID - 1, GRID - 1);

    async function die() {
        flash("snakeDeath");
        byId("lastScoreCount").textContent = String(length - LENGTH);
        show(byId("lastScore"), true);

        head = { x: 160, y: 160 };
        direction = directions.ArrowRight;
        cells = [];
        length = LENGTH;
        apple = { x: random(), y: random() };
        showScore();

        if (highScore) {
            const { result } = await getJSON<{ result: number }>(SCORES);
            highScore.textContent = String(result);
        }
    }

    function eat() {
        length++;
        flash("snakePoint");
        showScore();
        apple = { x: random(), y: random() };
        if (highScore) postJSON(SCORES, { score: length - LENGTH });
    }

    function step() {
        requestAnimationFrame(step);
        // Every fourth frame, so 15 times a second.
        if (++frames < 4) return;
        frames = 0;
        turned = false;

        // Going off one side comes back on the other.
        head = {
            x: (head.x + direction.x + canvas.width) % canvas.width,
            y: (head.y + direction.y + canvas.height) % canvas.height
        };
        cells = [head, ...cells].slice(0, length);

        context.clearRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = "red";
        draw(apple);
        context.fillStyle = "green";

        if (cells.slice(1).some((cell) => isAt(cell, head))) die();
        cells.forEach(draw);
        if (cells.length && isAt(head, apple)) eat();
    }

    /** Turn, unless that's straight ahead or back the way it came. */
    function turn(to: Position) {
        if (turned || !!to.x === !!direction.x) return;
        turned = true;
        direction = to;
    }

    document.addEventListener("keydown", (event) => {
        const key = keys[event.key.toLowerCase()] ?? event.key;
        // So the page doesn't scroll.
        if (key in directions || key === " ") event.preventDefault();
        if (key in directions) turn(directions[key]);
    });

    let touch: Position;
    document.addEventListener("touchstart", ({ changedTouches: [start] }) => {
        touch = { x: start.pageX, y: start.pageY };
    });
    document.addEventListener("touchend", ({ changedTouches: [end] }) => {
        const [x, y] = [end.pageX - touch.x, end.pageY - touch.y];
        if (!x && !y) return;
        if (Math.abs(x) > Math.abs(y))
            turn(x > 0 ? directions.ArrowRight : directions.ArrowLeft);
        else turn(y > 0 ? directions.ArrowDown : directions.ArrowUp);
    });

    showScore();
    requestAnimationFrame(step);
}

const canvas = document.getElementById("game");
if (canvas instanceof HTMLCanvasElement) play(canvas);
