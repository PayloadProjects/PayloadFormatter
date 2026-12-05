Payload Formatter for Notepad++
===============================

Format JSON or XML in Notepad++ with one shortcut (Ctrl+Alt+Shift+F),
using the same formatter as the Payload Formatter website.

* Formats the whole tab, or only the selected text if something is selected.
* Ctrl+Z undoes it. Windows line endings are kept.
* Fixes the common mistakes by itself, like the website's "Fix all" button:
  trailing commas, 'single quotes', True / False / None, unquoted names,
  curly quotes, needless backslashes such as \= and more.
* If a problem needs you, the document is left unchanged and the NppExec
  console says what is wrong and on which line.
* Nothing leaves your computer: it runs locally in Node.js.


WHERE EACH FILE GOES
--------------------
Only ONE file is copied into a folder. The script is pasted into
Notepad++, and this README is just the instructions.

  payload-format.mjs            -> copy into a folder   (Step 1)
  format-json-xml.nppexec.txt   -> open it, copy its text, paste it
                                   into NppExec          (Step 2)
  README.txt                    -> instructions, nothing to place


BEFORE YOU START (one time)
---------------------------
1. Install Node.js (the "LTS" version): https://nodejs.org
   To check it worked, open Command Prompt and type:  node --version
2. Install the NppExec plugin in Notepad++:
   Plugins > Plugins Admin... > search "NppExec" > tick it > Install.
   Notepad++ restarts.


STEP 1 - Put payload-format.mjs in place
----------------------------------------
1. Press Win+R, paste this line and press Enter:

       %APPDATA%\Notepad++\plugins\config

2. In the folder that opens, make a new folder named exactly:

       PayloadFormatter

3. Copy payload-format.mjs into that new folder. It should end up here:

       C:\Users\<you>\AppData\Roaming\Notepad++\plugins\config\PayloadFormatter\payload-format.mjs

   Portable Notepad++ (no installer): use the plugins\config folder next
   to notepad++.exe instead, so the file is at
   ...\plugins\config\PayloadFormatter\payload-format.mjs


STEP 2 - Add the script
-----------------------
1. In Notepad++ press F6
   (same as Plugins > NppExec > Execute NppExec Script...).
2. Delete whatever is in the box.
3. Open format-json-xml.nppexec.txt (in Notepad++ or Notepad),
   select all of it (Ctrl+A), copy (Ctrl+C) and paste it into the box.
4. Click Save..., type the name:  Format JSON or XML   and click Save.
5. Optional: open a tab with some JSON and click OK to try it.


STEP 3 - Add it to the menu
---------------------------
1. Plugins > NppExec > Advanced Options...
2. In "Associated script" pick:  Format JSON or XML
   ("Item name" fills in by itself).
3. Click Add/Modify.
4. Optional: tick "Place to the Macros submenu".
5. Click OK, then close and reopen Notepad++.


STEP 4 - Give it a shortcut
---------------------------
1. Settings > Shortcut Mapper...
2. Open the "Plugin commands" tab.
3. Find "Format JSON or XML" (type it in the Filter box at the bottom)
   and double-click it.
4. Tick Ctrl, Alt and Shift, choose F, click OK.
   If those keys are already used, Shortcut Mapper says so: pick others.


DONE
----
Open any JSON or XML and press Ctrl+Alt+Shift+F.

The NppExec console stays as it was (closed stays closed) and only opens
when a payload could not be formatted, to say why.


IF SOMETHING GOES WRONG
-----------------------
* "'node' is not recognized"
    Node.js is not installed, or Notepad++ was open while you installed
    it. Install Node.js, then close and reopen Notepad++.

* "Cannot find module ...payload-format.mjs"
    The file is not in plugins\config\PayloadFormatter. Check Step 1:
    the folder name must be exactly PayloadFormatter.

* "not formatted. Line 12, column 5: ..."
    The payload has a problem that can't be fixed safely by itself.
    Press Ctrl+G, go to that line, fix it, and run it again.

* Nothing happens at all
    Check that "Format JSON or XML" is in the Plugins > NppExec menu
    (Step 3) and that the shortcut is set (Step 4).


OTHER EDITORS
-------------
payload-format.mjs is an ordinary command:

    node payload-format.mjs <input-file> <output-file>

It exits with 0 when it wrote the formatted payload, 1 when the payload
has a problem that needs a person (the reason is printed), 2 on wrong
usage. Any editor that can run a command on a file can use it.
