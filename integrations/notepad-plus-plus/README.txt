Payload Formatter for Notepad++
===============================

Format JSON or XML in Notepad++ with one shortcut (Ctrl+F6),
using the same formatter as the Payload Formatter website.

* Formats the whole tab, or only the selected text if something is selected.
* Shows the result as a tree: the tab is switched to JSON or XML, so
  Notepad++ puts fold markers (boxes with - / +) in the margin next to
  every object, list and element. Click them to collapse or expand.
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
   If NppExec isn't listed, or there is no Plugins Admin, see the next
   section.


IF NPPEXEC IS NOT IN PLUGINS ADMIN
----------------------------------
First check:
* Plugins Admin lists only plugins you don't have yet. Look in the
  "Installed" tab too: if NppExec is there, it is already installed.
* No "Plugins Admin..." in the Plugins menu? Your Notepad++ is very old
  (before 7.6) or was installed without it. Update Notepad++ from
  https://notepad-plus-plus.org/downloads/ and try again, or install
  NppExec by hand as below.

Install NppExec by hand (about 2 minutes):
1. Find out whether your Notepad++ is 64-bit or 32-bit:
   ? > About Notepad++... The title says "(64-bit)" or "(32-bit)".

2. Open the NppExec downloads page:
       https://github.com/d0vgan/nppexec/releases/latest
   Under "Assets", download the file ending in:
       _dll_x64_PA.zip   for 64-bit Notepad++
       _dll_PA.zip       for 32-bit Notepad++
   (for example NppExec_08121_dll_x64_PA.zip; the number is the version.)

3. Close Notepad++ (all windows).

4. Open the zip. Inside is a folder named NppExec (plus a "doc" folder
   you can ignore). Copy that NppExec folder into Notepad++'s plugins
   folder, which is usually:
       C:\Program Files\Notepad++\plugins
   (32-bit Notepad++ on 64-bit Windows: C:\Program Files (x86)\Notepad++\plugins
    Portable Notepad++: the plugins folder next to notepad++.exe)
   Windows may ask for administrator permission: click Continue.

   When you're done this file must exist:
       C:\Program Files\Notepad++\plugins\NppExec\NppExec.dll

5. Start Notepad++. "NppExec" now appears in the Plugins menu.

If Notepad++ says the plugin is not compatible, you downloaded the other
bit version: delete plugins\NppExec and repeat with the other zip.
Company PCs sometimes block plugins; then ask your IT team to install
NppExec for you.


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


STEP 4 - Shortcut to use
------------------------
1. The first time after starting Notepad++, go to
   Plugins > NppExec > Execute NppExec Script...  or simply press F6,
   pick "Format JSON or XML" and click OK.
2. From then on use
   Plugins > NppExec > Execute Previous NppExec Script  or Ctrl+F6.

Ctrl+F6 repeats the last NppExec script you ran. If you run a different
NppExec script in between, press F6 and pick "Format JSON or XML" again.

Optional - a shortcut that always formats (even after other scripts):
1. Settings > Shortcut Mapper...  > "Plugin commands" tab.
2. Find "Format JSON or XML" (Filter box at the bottom), double-click it.
3. Pick free keys, for example Ctrl+Alt+Shift+F, and click OK.
   (This needs Step 3, so the script is in the menu.)


DONE
----
Open any JSON or XML and press Ctrl+F6 (F6 the first time).

Working with the tree:
  Click a - / + box in the margin   collapse or expand that part
  Alt+0                             collapse everything
  Alt+Shift+0                       expand everything
  Alt+1 ... Alt+8                   collapse to that depth (Alt+2 = top 2 levels)
No fold markers? Check that the language at the bottom right of the
window says JSON or XML, and that Settings > Preferences >
Margins/Border/Edge > "Folder Margin Style" is not set to None.

Want a separate tree panel on the side as well? Install "JSON Viewer"
from Plugins Admin and use Plugins > JSON Viewer > Show JSON Viewer.
It works alongside this formatter.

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
