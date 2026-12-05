// Notepad++ integration: the command-line formatter NppExec runs, and the
// NppExec script that calls it.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { formatForEditor } from '../integrations/notepad-plus-plus/payload-format.mjs';

const cli = fileURLToPath(new URL('../integrations/notepad-plus-plus/payload-format.mjs', import.meta.url));

// --- formatForEditor ---------------------------------------------------------
{
  const ok = formatForEditor('{"a":1,"b":[1,2]}');
  assert.equal(ok.ok, true);
  assert.equal(ok.formatted, '{\n  "a": 1,\n  "b": [\n    1,\n    2\n  ]\n}');

  const crlf = formatForEditor('{"a":1,\r\n"b":2}');
  assert.equal(crlf.formatted, '{\r\n  "a": 1,\r\n  "b": 2\r\n}', 'a Windows document keeps CRLF line endings');

  const bom = formatForEditor('﻿{"a":1}');
  assert.equal(bom.ok, true, 'a byte order mark is ignored');

  const fixed = formatForEditor("{'name': 'Sam', active: True, \"q\": \"x\\=1\", \"tags\": [1,2,],}");
  assert.equal(fixed.ok, true, 'safe fixes are applied, as Fix all does');
  assert.deepEqual(JSON.parse(fixed.formatted), { name: 'Sam', active: true, q: 'x=1', tags: [1, 2] });
  assert.match(fixed.note, /Fixed \d+ problems automatically/);

  const broken = formatForEditor('{\n  "a": @\n}');
  assert.equal(broken.ok, false, 'a problem that needs a person is not "fixed" by guessing');
  assert.equal(broken.line, 2);
  assert.match(broken.message, /^Line 2, column 8: Unexpected character "@"/);

  assert.equal(formatForEditor('<a><b>1</b></a>').formatted, '<a>\n\t<b>1</b>\n</a>');
  assert.equal(formatForEditor('hello').ok, false);
  assert.equal(formatForEditor('   ').ok, false);
}

// --- The command NppExec runs ------------------------------------------------
{
  const dir = mkdtempSync(join(tmpdir(), 'payload-npp-'));
  try {
    const input = join(dir, 'in file.txt');
    const output = join(dir, 'out file.txt');
    writeFileSync(input, '{"a":1}');
    const stdout = execFileSync(process.execPath, [cli, input, output], { encoding: 'utf8' });
    assert.equal(stdout.split('\n')[0], 'Payload Formatter: JSON formatted.', 'the first line names the type, for the script');
    writeFileSync(input, '<a><b>1</b></a>');
    const xmlOut = execFileSync(process.execPath, [cli, input, output], { encoding: 'utf8' });
    assert.equal(xmlOut.split('\n')[0], 'Payload Formatter: XML formatted.');
    writeFileSync(input, "{'a': 1,}");
    const noted = execFileSync(process.execPath, [cli, input, output], { encoding: 'utf8' }).split('\n');
    assert.equal(noted[0], 'Payload Formatter: JSON formatted.', 'notes never change the first line');
    assert.match(noted[1], /Fixed \d+ problems? automatically/, 'notes follow on their own line');
    writeFileSync(input, '{"a":1}');
    execFileSync(process.execPath, [cli, input, output]);
    const written = readFileSync(output, 'utf8');
    assert.equal(written, '﻿{\n  "a": 1\n}', 'output is UTF-8 with a BOM so NppExec reads it back exactly');

    rmSync(output);
    writeFileSync(input, '{"a": @}');
    const failed = spawnSync(process.execPath, [cli, input, output], { encoding: 'utf8' });
    assert.equal(failed.status, 1, 'exit code 1 tells the script to leave the tab alone');
    assert.match(failed.stderr, /not formatted\. Line 1, column 7/);
    assert.equal(existsSync(output), false, 'nothing is written for a payload with a problem');

    assert.equal(spawnSync(process.execPath, [cli], { encoding: 'utf8' }).status, 2, 'usage error');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// --- The NppExec script --------------------------------------------------------
{
  const script = readFileSync(new URL('../integrations/notepad-plus-plus/format-json-xml.nppexec.txt', import.meta.url), 'utf8');
  assert.match(script, /^npp_console \?/m, 'the console keeps its state (closed stays closed)');
  assert.match(script, /\$\(PLUGINS_CONFIG_DIR\)\\PayloadFormatter/, 'the program lives in the plugins config folder');
  assert.match(script, /^text_saveto \$\(pf_in\) :u-$/m, 'whole text saved as UTF-8, path unquoted (NppExec strips no quote without an encoding)');
  assert.match(script, /^text_loadfrom \$\(pf_out\)$/m, 'text_loadfrom takes the path unquoted');
  assert.match(script, /^sel_saveto \$\(pf_in\) :u-$/m, 'a selection is formatted on its own');
  assert.match(script, /^sel_loadfrom \$\(pf_out\)$/m);
  assert.match(script, /^sci_sendmsg 2143\b/m, 'SCI_GETSELECTIONSTART');
  assert.match(script, /^sci_sendmsg 2145\b/m, 'SCI_GETSELECTIONEND');
  const runs = script.match(/^cmd \/c del \/q "\$\(pf_out\)" 2>nul & node "\$\(pf_dir\)\\payload-format\.mjs" "\$\(pf_in\)" "\$\(pf_out\)"$/gm) || [];
  assert.equal(runs.length, 2, 'a stale result is deleted before each run, so a failed start never loads it');
  assert.equal((script.match(/^if \$\(EXITCODE\) != 0 goto failed$/gm) || []).length, 2, 'a failure never replaces the text');
  // A whole tab becomes JSON or XML so Notepad++ shows its fold tree;
  // NPPM_SETCURRENTLANGTYPE = 2030, L_JSON = 57, L_XML = 9.
  assert.match(script, /^npe_console local -- v\+$/m, '$(OUTPUT1) holds the first line Node prints');
  assert.match(script, /^set local is_xml ~ strfind "\$\(OUTPUT1\)" "XML formatted"$/m);
  assert.match(script, /^set local is_json ~ strfind "\$\(OUTPUT1\)" "JSON formatted"$/m);
  assert.match(script, /^npp_sendmsg 2030 0 57$/m, 'JSON language');
  assert.match(script, /^npp_sendmsg 2030 0 9$/m, 'XML language');
  const selectionPart = script.slice(script.indexOf(':selection'));
  assert.doesNotMatch(selectionPart.slice(0, selectionPart.indexOf(':failed')), /npp_sendmsg 2030/,
    'formatting a selection keeps the tab\'s language');
  for (const label of ['selection', 'failed', 'done', 'lang_xml']) assert.match(script, new RegExp(`^:${label}$`, 'm'));

  const readme = readFileSync(new URL('../integrations/notepad-plus-plus/README.txt', import.meta.url), 'utf8');
  assert.match(readme, /plugins\\config\\PayloadFormatter\\payload-format\.mjs/, 'the guide names the same folder');
  assert.match(readme, /Format JSON or XML/);
}

// --- The website build ships the download ---------------------------------------
{
  const build = readFileSync(new URL('../scripts/build.mjs', import.meta.url), 'utf8');
  assert.match(build, /payload-formatter-notepad-plus-plus\.zip/);
  assert.match(build, /entryPoints: \['integrations\/notepad-plus-plus\/payload-format\.mjs'\]/);
}

console.log('Notepad++ integration tests passed.');
