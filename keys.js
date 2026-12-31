// Used by the options page (options.js) and on every website (content.js).

// On a Mac, Super is Cmd, and Cmd+Left and Cmd+Right move the cursor in text. So nothing is set there at first.
const defaults = navigator.platform.startsWith("Mac")
  ? { back: "", forward: "" }
  : { back: "Super+Left", forward: "Super+Right" };

// The pressed keys as text, such as "Ctrl+Shift+H".
function shortcutOf(event) {
  const key = event.key === " " ? "Space" : event.key.replace("Arrow", "");
  return [
    event.ctrlKey && "Ctrl",
    event.altKey && "Alt",
    event.shiftKey && "Shift",
    event.metaKey && "Super",
    key.length === 1 ? key.toUpperCase() : key,
  ].filter(Boolean).join("+");
}
