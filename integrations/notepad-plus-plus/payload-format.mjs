#!/usr/bin/env node
// Payload Formatter for Notepad++ (and any editor that can run a command):
// formats the JSON or XML in one file and writes the result to another,
// using the same formatter as the website.
//
//   node payload-format.mjs <input-file> <output-file>
//
// Exit codes: 0 formatted (output written), 1 the payload has a problem
// that needs a person (nothing written; the reason is on stderr),
// 2 wrong usage or unreadable file.
//
// Safe fixes (trailing commas, single quotes, True/None, \= …) are applied
// first, the same ones the website's "Fix all" button makes. Line endings
// follow the input: a Windows (CRLF) document stays CRLF.
import { readFileSync, writeFileSync } from 'node:fs';
import { detectPayloadMode } from '../../src/format/payload-detection.js';
import { formatJsonBestEffort, formatXmlBestEffort } from '../../src/format/resilient-format.js';
import { diagnose, fixAll, guessMode } from '../../src/format/payload-diagnose.js';

export function formatForEditor(input) {
  let text = String(input ?? '');
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const crlf = /\r\n/.test(text);
  if (!text.trim()) return { ok: false, message: 'Nothing to format: the text is empty.' };

  const mode = detectPayloadMode(text).mode || guessMode(text);
  if (!mode) return { ok: false, message: 'This doesn\'t look like JSON or XML.' };

  const format = (source) => (mode === 'json' ? formatJsonBestEffort(source) : formatXmlBestEffort(source));
  let result = format(text);
  let fixed = 0;
  if (!result.valid) {
    const repaired = fixAll(text, mode);
    if (repaired.count) {
      const second = format(repaired.text);
      if (second.valid) {
        result = second;
        fixed = repaired.count;
      }
    }
  }
  if (!result.valid) {
    const issue = diagnose(text, mode) || diagnose(fixAll(text, mode).text, mode);
    const where = issue ? `Line ${issue.line}, column ${issue.col}: ` : '';
    const what = issue ? `${issue.message}.${issue.hint ? ` ${issue.hint}` : ''}` : (result.warning || 'The payload has a syntax error.');
    return { ok: false, message: `${where}${what}`, line: issue?.line, col: issue?.col };
  }

  let formatted = result.formatted;
  if (crlf) formatted = formatted.replace(/\r?\n/g, '\r\n');
  const notes = [];
  if (fixed) notes.push(`Fixed ${fixed} ${fixed === 1 ? 'problem' : 'problems'} automatically.`);
  if (result.repairNote) notes.push(result.repairNote);
  if (result.warning) notes.push(result.warning);
  return { ok: true, mode, formatted, fixed, note: notes.join(' ') };
}

function main(argv) {
  const [inputPath, outputPath] = argv;
  if (!inputPath || !outputPath) {
    process.stderr.write('Usage: node payload-format.mjs <input-file> <output-file>\n');
    return 2;
  }
  let input;
  try {
    input = readFileSync(inputPath, 'utf8');
  } catch (error) {
    process.stderr.write(`Payload Formatter: can't read ${inputPath} (${error.code || error.message}).\n`);
    return 2;
  }
  const result = formatForEditor(input);
  if (!result.ok) {
    process.stderr.write(`Payload Formatter: not formatted. ${result.message}\n`);
    return 1;
  }
  // With a byte order mark, NppExec reads the file back as UTF-8 for sure.
  writeFileSync(outputPath, `\uFEFF${result.formatted}`, 'utf8');
  // The first line is fixed ("Payload Formatter: JSON formatted.") so the
  // NppExec script can read it and switch the tab to JSON or XML; notes
  // follow on a line of their own.
  process.stdout.write(`Payload Formatter: ${result.mode.toUpperCase()} formatted.\n${result.note ? `${result.note}\n` : ''}`);
  return 0;
}

// Run only as a command, not when a test imports formatForEditor.
const invokedAs = process.argv[1] ? process.argv[1].replace(/\\/g, '/') : '';
if (invokedAs && import.meta.url.endsWith(invokedAs.split('/').pop())) {
  process.exitCode = main(process.argv.slice(2));
}
