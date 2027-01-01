// The shortcuts that browsers offer extensions do not accept Super, so this listens in the page and only works on websites.
const actions = { back: () => history.back(), forward: () => history.forward() };

let shortcuts; // none until they are read, because a default may have been cleared
async function load() {
  shortcuts = await browser.storage.local.get(defaults);
}
load();
browser.storage.onChanged.addListener(load); // so that open tabs follow the options page
addEventListener("pageshow", load); // a page that Firefox kept in memory to go back to missed the changes

addEventListener("keydown", (event) => {
  if (!shortcuts || !event.isTrusted || event.isComposing) return; // pages send made-up key events too
  const pressed = shortcutOf(event);
  if (!pressed) return; // or a key without a shortcut would match one that was cleared
  const action = Object.keys(actions).find((name) => shortcuts[name] === pressed);
  if (!action) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (event.repeat) return; // holding the keys goes one page, not many
  if (window === top) actions[action]();
  else browser.runtime.sendMessage(action); // a sandboxed frame cannot move the tab itself
}, true);
