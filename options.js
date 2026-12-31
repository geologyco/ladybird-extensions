const fields = [...document.querySelectorAll("input")];
const message = document.querySelector("output");
const nameOf = (field) => field.labels[0].textContent.trim();

async function show() {
  const shortcuts = await browser.storage.local.get(defaults);
  for (const field of fields) field.value = shortcuts[field.id];
}

async function record(event) {
  const field = event.target;
  const pressed = shortcutOf(event);
  if (pressed === "Tab" || pressed === "Shift+Tab") return; // still moves between the fields
  event.preventDefault();
  if (["Control", "Alt", "Shift", "Meta"].includes(event.key)) return; // wait for the key that goes with it
  const other = fields.find((other) => other !== field && other.value === pressed);
  if (!event.ctrlKey && !event.altKey && !event.metaKey && !/^F\d/.test(event.key)) {
    message.value = "Use Ctrl, Alt or Super with another key."; // a plain key would leave the page while typing
  } else if (other) {
    message.value = `${pressed} is already used for ${nameOf(other)}.`;
  } else {
    await browser.storage.local.set({ [field.id]: pressed });
    field.value = pressed;
    message.value = `${nameOf(field)} is now ${pressed}.`;
  }
}

for (const field of fields) field.addEventListener("keydown", record);
show();
