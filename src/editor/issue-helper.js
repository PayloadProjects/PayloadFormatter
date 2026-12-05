// Issue bar: when a payload is still broken after formatting, says what is
// wrong in plain words, where (line and column, underlined in the editor),
// and offers the fix when it is unambiguous. The diagnosis itself is pure
// logic in payload-diagnose.js; this module only shows it and applies the
// fix through the editor as an ordinary edit.
import { diagnose, fixAll, guessMode } from '../format/payload-diagnose.js';

// Re-checking while the user types waits for a pause; above this size the
// bar only refreshes on the next Format (a full scan per pause is wasteful).
const RECHECK_DELAY_MS = 400;
const MAX_LIVE_RECHECK_CHARS = 2 * 1024 * 1024;
// Up to this size the bar works out ahead of time how many problems Fix all
// would solve, so the button can say so; larger payloads work it out on click.
const MAX_PLAN_CHARS = 512 * 1024;

export function createIssueHelper({ syntaxEditor, getText, getMode, isPreview, isTree, showText, onFixed, onNext }) {
  const bar = document.querySelector('#issueBar');
  const title = document.querySelector('#issueTitle');
  const where = document.querySelector('#issueWhere');
  const hint = document.querySelector('#issueHint');
  const goBtn = document.querySelector('#issueGoBtn');
  const fixBtn = document.querySelector('#issueFixBtn');
  const fixAllBtn = document.querySelector('#issueFixAllBtn');
  const closeBtn = document.querySelector('#issueCloseBtn');
  if (!bar || !syntaxEditor?.showIssue) {
    return { check() { return null; }, hide() {}, edited() {}, current: () => null };
  }

  let current = null;
  // What Fix all would do for the current text: { text, count, issue }.
  let plan = null;
  let timer = 0;
  // A fix is being applied: its own 'input' event must not schedule a
  // second check on top of the immediate one.
  let applying = false;

  goBtn.addEventListener('click', () => {
    if (!current) return;
    if (isTree()) showText();
    syntaxEditor.reveal(current.from);
  });
  fixBtn.addEventListener('click', () => {
    if (!current?.fix) return;
    apply(current.fix.changes, 1);
  });
  // Fix all: every unambiguous fix in one edit (one undo step), stopping at
  // a problem that needs a person.
  fixAllBtn?.addEventListener('click', () => {
    if (!current?.fix) return;
    const text = getText();
    const result = plan && plan.source === text ? plan : fixAll(text, modeOf(text));
    if (!result.count) return;
    apply([{ from: 0, to: text.length, insert: result.text }], result.count);
  });

  function apply(changes, count) {
    applying = true;
    try {
      syntaxEditor.applyChanges(changes);
    } finally {
      applying = false;
    }
    const next = check();
    if (next) {
      syntaxEditor.reveal(next.from);
      onNext?.(next, count);
    } else {
      onFixed?.(count);
    }
  }

  function modeOf(text) {
    // Strict detection gives up on stray text before the payload; the
    // lenient guess still finds the JSON or XML so the bar can explain it.
    return getMode(text) || guessMode(text);
  }
  closeBtn?.addEventListener('click', hide);

  function hide() {
    clearTimeout(timer);
    current = null;
    plan = null;
    bar.hidden = true;
    syntaxEditor.showIssue(null);
  }

  // Diagnoses the visible payload; shows the bar for the first problem or
  // hides it when there is none. Returns the issue (or null).
  function check() {
    clearTimeout(timer);
    const text = getText();
    if (!text || isPreview()) {
      hide();
      return null;
    }
    const mode = modeOf(text);
    const issue = diagnose(text, mode);
    if (!issue) {
      hide();
      return null;
    }
    plan = null;
    if (issue.fix && text.length <= MAX_PLAN_CHARS) plan = { ...fixAll(text, mode), source: text };
    show(issue);
    return issue;
  }

  function show(issue) {
    current = issue;
    title.textContent = issue.message;
    hint.textContent = issue.hint || '';
    goBtn.textContent = `Go to line ${issue.line.toLocaleString()}`;
    fixBtn.hidden = !issue.fix;
    fixBtn.textContent = issue.fix ? issue.fix.label : '';
    fixBtn.title = issue.fix ? 'Fix this problem only' : '';
    // Fix all shows when it would do more than the single fix: a known
    // count of two or more, or a payload too large to count ahead.
    const many = issue.fix && (plan ? plan.count >= 2 : true);
    if (fixAllBtn) {
      fixAllBtn.hidden = !many;
      fixAllBtn.textContent = plan ? `Fix all ${plan.count.toLocaleString()}` : 'Fix all';
      fixAllBtn.title = plan
        ? `Apply ${plan.count.toLocaleString()} fixes in one step${plan.issue ? '; one problem after them needs you' : ''}`
        : 'Apply every fix that is safe to make automatically';
    }
    // With Fix all on offer, the single fix steps back to a plain button.
    fixBtn.classList.toggle('primary', !many);
    where.textContent = `Line ${issue.line.toLocaleString()}, column ${issue.col.toLocaleString()}`
      + (plan && plan.count >= 2 ? ` · ${plan.count.toLocaleString()} fixable problems` : '');
    bar.hidden = false;
    syntaxEditor.showIssue(issue);
  }

  // The user edited the payload: the marked spot may have moved, so re-check
  // after a pause while the bar is showing. When their own edit is what made
  // the payload valid (say, deleting a stray ':'), finish the job the way the
  // fix button does and format it.
  function edited() {
    if (!current || applying) return;
    clearTimeout(timer);
    if (getText().length > MAX_LIVE_RECHECK_CHARS) return;
    timer = setTimeout(() => {
      if (!check()) onFixed?.(null);
    }, RECHECK_DELAY_MS);
  }

  return { check, hide, edited, current: () => current };
}
