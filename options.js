const fields = [...document.querySelectorAll("input")];
const form = document.querySelector("form");
const controls = document.querySelector("fieldset");
const message = document.querySelector("output");
const nameOf = (field) => field.labels[0].textContent;
const namedKeys = [
  "Left", "Right", "Up", "Down", "Space", "Enter", "Escape", "Tab", "Backspace", "Delete", "Insert",
  "Home", "End", "PageUp", "PageDown", "Pause", "PrintScreen", "ContextMenu", "Copy", "Cut", "Paste",
  "CapsLock", "NumLock", "ScrollLock",
];

// Empty means disabled. Invalid text must never silently disable a shortcut.
function parseShortcut(text) {
  if (!text.trim()) return "";
  const parts = text.trim().toLowerCase().split(/\s*\+\s*(?=.)/); // keep the last + in Ctrl++
  const last = parts.pop().replace(/^arrow(?=left$|right$|up$|down$)/, "");
  const key = [...last].length === 1 || isFunctionKey(last)
    ? last.toUpperCase() : namedKeys.find((name) => name.toLowerCase() === last);
  const mods = new Set(parts.map((part) => {
    if (part === "control") return "ctrl";
    if (part === "meta" || part === "cmd") return "super";
    return part;
  }));
  if (!key || mods.size !== parts.length || [...mods].some((m) => !["ctrl", "alt", "shift", "super"].includes(m))) return null;
  return shortcutOf({
    key, ctrlKey: mods.has("ctrl"), altKey: mods.has("alt"), shiftKey: mods.has("shift"), metaKey: mods.has("super"),
  }) || null;
}

function show(shortcuts) {
  for (const field of fields) field.value = shortcuts[field.id];
}

function changed() {
  message.value = "Choose Save changes to apply your shortcuts.";
}

for (const field of fields) {
  const record = field.parentElement.querySelector(".record");
  const clear = field.parentElement.querySelector(".clear");
  function stopRecording(shortcut) {
    if (record.getAttribute("aria-pressed") !== "true") return;
    record.setAttribute("aria-pressed", "false");
    record.textContent = "Record";
    if (shortcut) {
      field.value = shortcut;
      changed();
    } else {
      message.value = "Recording canceled.";
    }
  }
  record.onclick = () => {
    if (record.getAttribute("aria-pressed") === "true") return stopRecording();
    record.focus();
    record.setAttribute("aria-pressed", "true");
    record.textContent = "Cancel";
    message.value = `Press a shortcut for ${nameOf(field)}. Esc cancels.`;
  };
  record.onblur = () => stopRecording();
  record.onkeydown = (event) => {
    if (record.getAttribute("aria-pressed") !== "true") return;
    const shortcut = shortcutOf(event);
    if (!shortcut && event.key === "Tab") return;
    event.preventDefault();
    if (!shortcut && event.key === "Escape") return stopRecording();
    if (event.repeat || event.isComposing || ["Control", "Alt", "Shift", "Meta"].includes(event.key)) return;
    if (!shortcut || !parseShortcut(shortcut)) {
      message.value = "Use Ctrl, Alt or Super with another key, or press a function key.";
      return;
    }
    stopRecording(shortcut);
  };
  clear.onclick = () => {
    field.value = "";
    changed();
  };
  field.oninput = changed;
}

document.querySelector("#reset").onclick = () => {
  show(defaults);
  changed();
};

form.onsubmit = async (event) => {
  event.preventDefault();
  if (controls.disabled) return;
  const shortcuts = {};
  for (const field of fields) {
    const shortcut = parseShortcut(field.value);
    if (shortcut === null) {
      message.value = `Invalid ${nameOf(field)} shortcut. Try Alt+H or F8.`;
      field.focus();
      return;
    }
    shortcuts[field.id] = shortcut;
  }
  if (shortcuts.back && shortcuts.back === shortcuts.forward) {
    message.value = "Back and Forward need different shortcuts.";
    return;
  }
  controls.disabled = true;
  try {
    await browser.storage.local.set(shortcuts);
    show(shortcuts);
    message.value = "Shortcuts saved.";
  } catch {
    message.value = "Couldn’t save shortcuts. Try again.";
  } finally {
    controls.disabled = false;
  }
};

browser.storage.local.get(defaults).then((shortcuts) => {
  show(shortcuts);
  controls.disabled = false;
}, () => {
  message.value = "Couldn’t load shortcuts. Reopen Options to try again.";
});
