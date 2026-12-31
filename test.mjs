// Run with: node --test
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

// Runs the extension with just enough of a browser around it, and returns ways to press keys in it.
function start(platform = "Linux x86_64") {
  const went = [], saved = {}, message = { value: "" };
  const inPage = { keydown: [], pageshow: [] }, onChanged = [];
  const fields = ["Back", "Forward"].map((name) => ({
    id: name.toLowerCase(),
    value: "",
    labels: [{ textContent: `${name} ` }],
    addEventListener(type, listener) { this.listener = listener; },
  }));
  const context = vm.createContext({
    navigator: { platform },
    document: { querySelectorAll: () => fields, querySelector: () => message },
    history: { back: () => went.push("back"), forward: () => went.push("forward") },
    addEventListener: (type, listener) => inPage[type].push(listener),
    browser: {
      storage: {
        local: {
          get: async (defaults) => ({ ...defaults, ...saved }),
          set: async (items) => {
            Object.assign(saved, items);
            for (const listener of onChanged) await listener();
          },
        },
        onChanged: { addListener: (listener) => onChanged.push(listener) },
      },
    },
  });
  for (const file of ["keys.js", "content.js", "options.js"])
    vm.runInContext(fs.readFileSync(new URL(file, import.meta.url), "utf8"), context);

  const eventOf = (key, more) => ({
    key, isTrusted: true, ...more, preventDefault() { this.prevented = true; }, stopImmediatePropagation() {},
  });
  return {
    fields, saved, message,
    showAgain: () => Promise.all(inPage.pageshow.map((listener) => listener())),
    // Where the keys lead when they are pressed on a website.
    press(key, more) {
      went.length = 0;
      for (const listener of inPage.keydown) listener(eventOf(key, more));
      return went.join();
    },
    async record(field, key, more) {
      const event = eventOf(key, { ...more, target: field });
      await field.listener(event);
      return event;
    },
  };
}

test("Super+Left and Super+Right go back and forward", () => {
  const { press } = start();
  assert.equal(press("ArrowLeft", { metaKey: true }), "back");
  assert.equal(press("ArrowRight", { metaKey: true }), "forward");
  assert.equal(press("ArrowLeft"), "");
  assert.equal(press("ArrowLeft", { metaKey: true, shiftKey: true }), "");
  assert.equal(press("ArrowLeft", { metaKey: true, repeat: true }), "", "holding the keys goes one page");
  assert.equal(press(undefined, { isTrusted: false }), "", "a page can send events without a key");
});

test("the options page changes the keys in open tabs", async () => {
  const { fields: [back], saved, message, press, record } = start();
  await record(back, "Alt", { altKey: true });
  assert.deepEqual(saved, {}, "a modifier waits for another key");
  await record(back, "h", { altKey: true });
  assert.deepEqual(saved, { back: "Alt+H" });
  assert.equal(back.value, "Alt+H");
  assert.equal(message.value, "Back is now Alt+H.");
  assert.equal(press("h", { altKey: true }), "back");
  assert.equal(press("ArrowLeft", { metaKey: true }), "");
});

test("a page that was kept in memory catches up", async () => {
  const { saved, press, showAgain } = start();
  saved.back = "Alt+H"; // changed while the page could not hear of it
  await showAgain();
  assert.equal(press("h", { altKey: true }), "back");
});

test("the options page refuses keys that get in the way", async () => {
  const { fields: [back], saved, message, record } = start();
  await record(back, "h");
  assert.match(message.value, /^Use Ctrl, Alt or Super/);
  await record(back, "ArrowRight", { metaKey: true });
  assert.equal(message.value, "Super+Right is already used for Forward.");
  assert.deepEqual(saved, {});
  assert.equal((await record(back, "Tab")).prevented, undefined, "Tab still moves between the fields");
});

test("nothing is set on a Mac at first", () => {
  assert.equal(start("MacIntel").press("ArrowLeft", { metaKey: true }), "");
});
