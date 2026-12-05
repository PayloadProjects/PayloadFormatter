Payload Formatter for Notepad++
===============================

Formats the JSON or XML in the current Notepad++ tab with one shortcut, using
the same formatter as the Payload Formatter website. With text selected, only
the selection is formatted. Ctrl+Z undoes it.

It also fixes the common mistakes the website's "Fix all" button fixes:
trailing commas, 'single quotes', True / False / None, unquoted names,
curly quotes, needless backslashes such as \= and more. If a problem needs
you, the document is left as it is and the NppExec console says what is
wrong and on which line.

Nothing leaves your computer: the formatting runs locally in Node.js.


What you need
-------------
* Notepad++ (Windows).
* Node.js, version 18 or newer: https://nodejs.org (the LTS installer).
  Check it in a Command Prompt with:  node --version
* The NppExec plugin (free). In Notepad++: Plugins > Plugins Admin,
  search for "NppExec", tick it and click Install. Notepad++ restarts.


Install (about 2 minutes)
-------------------------
1. Copy the program file.

   In Notepad++ open Plugins > Open Plugins Folder... You now see the
   "plugins" folder. Go into "config" inside it. (For a normal install
   that is %APPDATA%\Notepad++\plugins\config.)

   Make a folder there named exactly:  PayloadFormatter
   Copy payload-format.mjs into it, so you have:

       ...\plugins\config\PayloadFormatter\payload-format.mjs

2. Add the script.

   Plugins > NppExec > Execute NppExec Script...   (or press F6)
   Delete what is in the box, then paste everything from
   format-json-xml.nppexec.txt.
   Click Save..., type the name:  Format JSON or XML   and click Save.
   Click OK once to try it on the current tab.

3. Put it in the menu.

   Plugins > NppExec > Advanced Options...
   * Under "Menu item", in "Associated script" pick  Format JSON or XML
     ("Item name" fills in by itself).
   * Click "Add/Modify".
   * Tick "Place to the Macros submenu" (optional, handy).
   * Click OK and restart Notepad++.

4. Give it a shortcut.

   Settings > Shortcut Mapper... > "Plugin commands" tab.
   Find "Format JSON or XML" (filter box at the bottom), double-click it,
   choose  Ctrl + Alt + Shift + F  (or any free keys) and click OK.
   If the keys are already used, Shortcut Mapper says so: pick others.

Done. Press Ctrl+Alt+Shift+F in any tab with JSON or XML.

The NppExec console stays as it was (closed stays closed) and only opens
when a payload could not be formatted, to say why.


If something goes wrong
-----------------------
* "'node' is not recognized" in the console: install Node.js, then restart
  Notepad++ so it sees the new PATH.
* "Cannot find module ...payload-format.mjs": the file is not in
  plugins\config\PayloadFormatter. Check the folder name and step 1.
* "not formatted. Line 12, column 5: ..." : the payload has a problem
  that can't be fixed safely by itself. Go to that line, fix it, run it
  again. (Ctrl+G jumps to a line.)
* Portable Notepad++: the config folder is the "plugins\config" folder
  next to notepad++.exe; the script finds it either way.


Other editors
-------------
payload-format.mjs is an ordinary command:

    node payload-format.mjs <input-file> <output-file>

It exits with 0 when it wrote the formatted payload, 1 when the payload
has a problem that needs a person (the reason is printed), 2 on wrong
usage. Any editor that can run a command on a file can use it.
