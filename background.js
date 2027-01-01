// What content.js asks for from inside a frame.
const actions = { back: browser.tabs.goBack, forward: browser.tabs.goForward };
browser.runtime.onMessage.addListener((action, { tab }) => actions[action](tab.id));

// Ladybird only runs content scripts in pages that load while the extension is on, so this adds them to the open ones.
// Two copies never act on one press, as the first keeps the keys from the second. The browser's own pages refuse them.
const files = browser.runtime.getManifest().content_scripts[0].js;
browser.tabs.query({}).then((tabs) => {
  for (const tab of tabs)
    browser.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, files }).catch(() => {});
});
