# AI-200 Preparation

Open `index.html` in Edge or Chrome (double-click). It works offline.

- **Mock exam**: timed exam or practice mode, flag for review, score out of 1000, retry missed questions.
- **Study notes**: detailed summary per module (printable).
- **Command drill**: type the lab commands from memory and check them.
- **All answers**: every question with its answer and explanation (printable).
- **History**: past scores. They are stored in your browser, so use "Back up history" now and then.

## Daily update
1. Copy the whole text of the next Microsoft Learn module.
2. Send it to Claude with this folder connected and say: "Add this as the next module."
3. Claude adds `modules/NN-name/module.js` and one line in `modules/manifest.js`.

Suggested daily routine: read the notes, do a practice run on the new module,
then an exam run across all modules, then retry missed questions.

## Writing rules for every update
- Assume the learner knows nothing about the topic. Explain each term before using it.
- Include everything in detail: what it is, why, each part of every command, examples, common mistakes.
- Use simple English, tables and worked examples.
- Aim at passing the exam (memory lists, traps, practice questions) and at later reference.

## Module format (for whoever adds one)
`window.AI200.addModule({ id, title, domain, added, topics [{id, title, html}], cases, questions })`
Every question needs a `topic` id so that "Show answer" can teach it.
with `domain` one of `containers`, `data`, `connect`, `secure`.
Use `modules/01-acr/module.js` as the template and check facts against current Microsoft docs.

## Note
Questions are original practice questions written from the module and Microsoft documentation.
They are not real exam questions.
"# AI-200-Prep" 
