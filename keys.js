// Used by the options page (options.js) and on every website (content.js).

// On a Mac, Super is Cmd, and Cmd+Left and Cmd+Right move the cursor in text. So nothing is set there at first.
const defaults = navigator.platform.startsWith("Mac")
  ? { back: "", forward: "" }
  : { back: "Super+Left", forward: "Super+Right" };

const isFunctionKey = (key) => /^F([1-9]|1\d|2[0-4])$/i.test(key);

// Use the same spelling and modifier order for typing, recording and matching.
function shortcutOf({ key, ctrlKey, altKey, shiftKey, metaKey }) {
  if (!key || (!ctrlKey && !altKey && !metaKey && !isFunctionKey(key))) return "";
  if (["Control", "Alt", "Shift", "Meta", "AltGraph", "OS", "Dead", "Unidentified", "Process"].includes(key)) return "";
  key = key === " " ? "Space" : key.replace(/^Arrow/, "");
  return [
    ctrlKey && "Ctrl",
    altKey && "Alt",
    shiftKey && "Shift",
    metaKey && "Super",
    key.length === 1 ? key.toUpperCase() : key,
  ].filter(Boolean).join("+");
}
