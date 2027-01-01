# Custom Keymap

Your own keyboard shortcuts, in [Ladybird](https://ladybird.org) and Firefox.

`Super+Left` goes back and `Super+Right` goes forward until you set your own in the extension's options: choose
**Record** and press the keys, or type a shortcut such as `Alt+H` or `F8`. **Clear** turns one off. Open tabs follow as
soon as you save.

## Install

In Ladybird:

1. Download [custom-keymap.zip](https://github.com/geologyco/ladybird-extensions/releases/latest/download/custom-keymap.zip).
2. In `about:settings`, under Advanced, turn on **Allow unsigned extensions**.
3. In `about:extensions`, choose **Install or update from file…**, pick the zip and confirm.
4. Choose **Options** next to Custom Keymap to set your keys.

Firefox only installs extensions that Mozilla has signed, which this one is not yet. You can try it until Firefox closes:
in `about:debugging#/runtime/this-firefox`, choose **Load Temporary Add-on…** and pick the zip.

## Good to know

- The keys work on websites, not on the browser's own pages or in the address bar. In private windows they only work if
  you allow the extension to run there.
- A shortcut needs Ctrl, Alt or Super, or a function key. Keys that the browser or your desktop takes first never reach
  the extension. GNOME, KDE and Windows arrange windows with `Super+Left` and `Super+Right`, so choose others there.
- Yours come before the browser's on websites. With `Ctrl+R` as a shortcut, for example, it no longer reloads the page.
- On a Mac, Super is Cmd. Nothing is set there at first, because `Cmd+Left` and `Cmd+Right` move the cursor in text.
- It asks for access to all websites, and to run scripts on them, to see the keys that you press there. It only stores
  your shortcuts, in the browser, and sends nothing anywhere.

## Development

`ladybird --load-extension .` runs it from this folder, and `node --test` checks it. To package it:

```sh
bsdtar -caf custom-keymap.zip manifest.json *.html *.js LICENSE
```

## License

[MIT](LICENSE)
