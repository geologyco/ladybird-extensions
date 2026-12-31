// The shortcuts that browsers offer extensions do not accept Super, so this listens in the page and only works on websites.
const actions = { back: () => history.back(), forward: () => history.forward() };

let shortcuts = defaults;
async function load() {
  shortcuts = await browser.storage.local.get(defaults);
}
load();
browser.storage.onChanged.addListener(load); // so that open tabs follow the options page
addEventListener("pageshow", load); // a page that Firefox kept in memory to go back to missed the changes

addEventListener("keydown", (event) => {
  if (!event.isTrusted) return; // pages send made-up key events too, some without a key
  const pressed = shortcutOf(event);
  const action = Object.keys(actions).find((name) => shortcuts[name] === pressed);
  if (!action) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  if (!event.repeat) actions[action](); // holding the keys goes one page, not many
}, true);
