// Run with: node --test
import assert from "node:assert/strict";
import fs from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

const read = (file) => fs.readFileSync(new URL(file, import.meta.url), "utf8");
const manifest = JSON.parse(read("manifest.json"));

// Runs the extension with just enough of a browser around it, and returns ways to press keys in it.
async function start(saved = {}, platform = "Linux x86_64", framed = false) {
  const went = [], message = {}, form = {}, reset = {}, controls = { disabled: true };
  const inPage = { keydown: [], pageshow: [] }, onChanged = [];
  const elements = { output: message, form, "#reset": reset, fieldset: controls };
  const fields = ["Back", "Forward"].map((name) => {
    const record = {
      focus() {},
      getAttribute(key) { return this[key]; },
      setAttribute(key, value) { this[key] = value; },
    };
    const clear = {};
    return {
      id: name.toLowerCase(), labels: [{ textContent: name }], focus() {},
      record, clear, parentElement: { querySelector: (selector) => selector === ".record" ? record : clear },
    };
  });
  let ask;
  vm.runInNewContext(read("background.js"), {
    browser: {
      runtime: { getManifest: () => manifest, onMessage: { addListener: (listener) => { ask = listener; } } },
      tabs: { query: async () => [], goBack: (id) => went.push(`tab ${id} back`), goForward: (id) => went.push(`tab ${id} forward`) },
    },
  });
  const context = vm.createContext({
    navigator: { platform },
    document: { querySelectorAll: () => fields, querySelector: (selector) => elements[selector] },
    history: { back: () => went.push("back"), forward: () => went.push("forward") },
    addEventListener: (type, listener) => inPage[type].push(listener),
    browser: {
      runtime: { sendMessage: (action) => ask(action, { tab: { id: 7 } }) },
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
  context.window = context;
  context.top = framed ? {} : context;
  for (const file of [...manifest.content_scripts[0].js, "options.js"]) vm.runInContext(read(file), context);

  await new Promise(setImmediate); // let the initial storage reads finish
  const eventOf = (key, more) => ({
    key, isTrusted: true, ...more, preventDefault() { this.prevented = true; }, stopImmediatePropagation() {},
  });
  return {
    fields, saved, message, reset: reset.onclick, save: () => form.onsubmit(eventOf()),
    showAgain: () => Promise.all(inPage.pageshow.map((listener) => listener())),
    // Where the keys lead when they are pressed on a website.
    press(key, more) {
      went.length = 0;
      for (const listener of inPage.keydown) listener(eventOf(key, more));
      return went.join();
    },
    record(field, key, more) {
      const event = eventOf(key, more);
      field.record.onkeydown(event);
      return event;
    },
  };
}

test("Super+Left and Super+Right go back and forward", async () => {
  const { press } = await start();
  assert.equal(press("ArrowLeft", { metaKey: true }), "back");
  assert.equal(press("ArrowRight", { metaKey: true }), "forward");
  assert.equal(press("ArrowLeft"), "");
  assert.equal(press("ArrowLeft", { metaKey: true, shiftKey: true }), "");
  assert.equal(press("ArrowLeft", { metaKey: true, repeat: true }), "", "holding the keys goes one page");
  assert.equal(press("ArrowLeft", { metaKey: true, isTrusted: false }), "");
  assert.equal(press("ArrowLeft", { metaKey: true, isComposing: true }), "");
  assert.equal(press(undefined, { isTrusted: false }), "", "a page can send events without a key");
});

test("a frame asks for the tab to move, which a sandboxed one cannot do itself", async () => {
  const { press } = await start({}, undefined, true);
  assert.equal(press("ArrowLeft", { metaKey: true }), "tab 7 back");
  assert.equal(press("ArrowRight", { metaKey: true }), "tab 7 forward");
});

test("tabs that are already open get the keys too", async () => {
  const added = [];
  vm.runInNewContext(read("background.js"), {
    browser: {
      runtime: { getManifest: () => manifest, onMessage: { addListener() {} } },
      tabs: { query: async () => [{ id: 1 }, { id: 2 }, { id: 3 }] },
      scripting: {
        async executeScript({ target, files }) {
          if (target.tabId === 1) throw new Error("one of the browser's own pages");
          added.push([target.tabId, ...files]);
        },
      },
    },
  });
  await new Promise(setImmediate);
  assert.deepEqual(added, [[2, "keys.js", "content.js"], [3, "keys.js", "content.js"]]);
});

test("recording and typing update open tabs together on save", async () => {
  const { fields: [back, forward], saved, message, press, record, save } = await start({ back: "Ctrl+R" });
  assert.equal(back.value, "Ctrl+R");
  assert.equal(forward.value, "Super+Right");
  back.record.onclick();
  record(back, "Alt", { altKey: true });
  assert.equal(back.value, "Ctrl+R", "a modifier waits for another key");
  record(back, "h", { altKey: true });
  assert.equal(back.value, "Alt+H");
  forward.value = " shift + Control + arrowRIGHT ";
  assert.equal(press("r", { ctrlKey: true }), "back");
  await save();
  assert.deepEqual(saved, { back: "Alt+H", forward: "Ctrl+Shift+Right" });
  assert.equal(message.value, "Shortcuts saved.");
  assert.equal(press("h", { altKey: true }), "back");
  assert.equal(press("ArrowRight", { shiftKey: true, ctrlKey: true }), "forward");
  assert.equal(press("r", { ctrlKey: true }), "");
});

test("a page that was kept in memory catches up", async () => {
  const { saved, press, showAgain } = await start();
  saved.back = "Alt+H"; // changed while the page could not hear of it
  await showAgain();
  assert.equal(press("h", { altKey: true }), "back");
});

test("recording can be canceled, and typing keys and duplicates cannot be saved", async () => {
  const { fields: [back], saved, message, record, save } = await start();
  back.record.onclick();
  record(back, "h");
  assert.match(message.value, /^Use Ctrl, Alt or Super/);
  assert.equal(record(back, "Tab").prevented, undefined, "Tab still moves between the controls");
  record(back, "Escape");
  record(back, "h", { altKey: true });
  assert.equal(back.value, "Super+Left");
  for (const invalid of ["h", "Shift+H", "Ctrl+", "Alt+Control", "Ctrl+Ctrl+H", "F25", "Alt+Unknown"]) {
    back.value = invalid;
    await save();
    assert.match(message.value, /Invalid Back/, invalid);
  }
  back.value = "meta+ArrowRight";
  await save();
  assert.match(message.value, /different shortcuts/);
  assert.deepEqual(saved, {});
});

test("clearing one or both shortcuts persists until defaults are restored", async () => {
  const { fields: [back, forward], saved, save, press } = await start();
  back.clear.onclick();
  await save();
  assert.equal(press("ArrowLeft", { metaKey: true }), "");
  assert.equal(press("ArrowRight", { metaKey: true }), "forward");
  forward.clear.onclick();
  await save();
  assert.deepEqual(saved, { back: "", forward: "" });
  const reopened = await start(saved);
  assert.equal(reopened.press("ArrowRight", { metaKey: true }), "");
  assert.equal(reopened.press("x"), "");
  reopened.reset();
  await reopened.save();
  assert.deepEqual(saved, { back: "Super+Left", forward: "Super+Right" });
  assert.equal(reopened.press("ArrowLeft", { metaKey: true }), "back");
});

test("function keys and punctuation work, and resetting on a Mac turns both off", async () => {
  const { fields: [back, forward], press, save, reset, saved } = await start({}, "MacIntel");
  assert.equal(press("ArrowLeft", { metaKey: true }), "");
  back.value = "f8";
  forward.value = "ctrl+shift++";
  await save();
  assert.equal(press("F8"), "back");
  assert.equal(press("+", { ctrlKey: true, shiftKey: true }), "forward");
  reset();
  await save();
  assert.deepEqual(saved, { back: "", forward: "" });
});
