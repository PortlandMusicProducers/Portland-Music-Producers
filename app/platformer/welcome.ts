import type { Colors } from "./appearance";
import { Character } from "./character";
import { pickGreeting } from "./greetings";
import { spawnBody, tuning } from "./physics";
import { cleanName, nameLength } from "../visitors/identity";

type Ask = {
  colors: Colors;
  calm: boolean;
  /** Their current name, when changing it. */
  name?: string;
  /** Takes the tag away unanswered, such as when the page it belongs to goes away. */
  signal?: AbortSignal;
};

/**
 * A "Hello, my name is" name tag to fill in: how visitors introduce themselves before their
 * character joins everyone else's, and how they change their name later. One field, Enter or
 * the button to go. A first name tag can't be skipped: Escape does nothing. When changing a name,
 * Escape keeps the old one. Resolves to the name, or null if not given.
 */
export function askName({ colors, calm, name = "", signal }: Ask): Promise<string | null> {
  const changing = name !== "";
  const dialog = document.createElement("dialog");
  dialog.className = "platformer-welcome";
  dialog.setAttribute("aria-labelledby", "platformer-welcome-title");
  // A first name tag is how you come in, so it can't be dismissed; changing a name later can be.
  if (!changing) dialog.setAttribute("closedby", "none");
  // Picked once, so it stays the same for as long as the tag is open.
  const greeting = pickGreeting();
  if (!changing) dialog.setAttribute("aria-describedby", "platformer-welcome-line");
  dialog.innerHTML = `
    <form method="dialog" novalidate>
      ${
        changing
          ? `<h2 class="platformer-welcome-heading" id="platformer-welcome-title">Change your name tag</h2>`
          : `<div class="platformer-welcome-intro">
        <h2 class="platformer-welcome-heading" id="platformer-welcome-title"></h2>
        <p class="platformer-welcome-line" id="platformer-welcome-line"></p>
      </div>`
      }
      <div class="platformer-nametag">
        <div class="platformer-nametag-top"><strong>Hello</strong><span>my name is</span></div>
        <div class="platformer-nametag-body">
          <span class="platformer-nametag-you" aria-hidden="true"></span>
          <label class="visually-hidden" for="platformer-name">Your name</label>
          <input id="platformer-name" name="name" type="text" maxlength="${nameLength}" autocomplete="nickname" autocapitalize="words" spellcheck="false" enterkeyhint="go" placeholder="Your name" required>
        </div>
      </div>
      <button class="button" type="submit">${changing ? "Save" : "Come on in!"}</button>
      ${changing ? "" : `<p class="platformer-welcome-remember">We'll remember your name for next time.</p>`}
    </form>`;
  if (!changing) {
    dialog.querySelector(".platformer-welcome-heading")!.textContent = greeting.heading;
    dialog.querySelector(".platformer-welcome-line")!.textContent = greeting.line;
  }
  const form = dialog.querySelector("form")!;
  const input = dialog.querySelector("input")!;
  input.value = name;

  // A preview of their character, standing in the corner of the tag.
  const you = new Character(colors, calm);
  const size = 96;
  you.resize(size);
  you.element.className = "platformer-preview";
  dialog.querySelector(".platformer-nametag-you")!.append(you.element);
  const t = tuning(1, size / 48);
  const body = spawnBody(0, 0);
  body.ground = {} as never;
  let frame = 0;
  let last = performance.now();
  const animate = (now: number) => {
    frame = requestAnimationFrame(animate);
    you.update(body, t, Math.min(0.05, (now - last) / 1000), false);
    last = now;
    you.draw(body, t);
  };
  frame = requestAnimationFrame(animate);

  document.body.append(dialog);
  dialog.showModal();
  input.focus();
  if (changing) input.select();

  return new Promise((resolve) => {
    let answer: string | null = null;
    let aborted = false;
    signal?.addEventListener("abort", () => {
      aborted = true;
      dialog.close();
    });
    input.addEventListener("input", () => input.setCustomValidity(""));
    form.addEventListener("submit", (event) => {
      const clean = cleanName(input.value);
      if (!clean) {
        event.preventDefault();
        input.setCustomValidity("Type a name to go on.");
        input.reportValidity();
        return;
      }
      answer = clean;
      you.greet();
    });
    dialog.addEventListener("cancel", (event) => {
      if (!changing) event.preventDefault();
    });
    dialog.addEventListener("close", () => {
      if (!changing && answer === null && !aborted) {
        // Some browsers close anyway on a second Escape: open it straight back up.
        dialog.showModal();
        input.focus();
        return;
      }
      cancelAnimationFrame(frame);
      dialog.remove();
      resolve(answer);
    });
  });
}
