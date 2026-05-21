// Auto-generated. Per-entity form-enhancements config for "DuPont-Kennzahlenbaum".
// The sandbox sub-agent (Step 0) may overwrite this file with a richer config.
// Schema: see ./types.ts.

import type { FormEnhancements } from './types';

export const formEnhancements: FormEnhancements = {
  fieldOrder: [
    'bezeichnung',
    'nettoumsatz',
    'variable_kosten',
    'fixe_kosten',
    'zahlungsmittel',
    'debitoren',
    'bestaende',
    'anlagevermoegen',
  ],
  defaults: {
    'nettoumsatz': { kind: 'literal', value: 0 },
    'variable_kosten': { kind: 'literal', value: 0 },
    'fixe_kosten': { kind: 'literal', value: 0 },
    'zahlungsmittel': { kind: 'literal', value: 0 },
    'debitoren': { kind: 'literal', value: 0 },
    'bestaende': { kind: 'literal', value: 0 },
    'anlagevermoegen': { kind: 'literal', value: 0 },
  },
  computed: {
    '_gewinn': { op: 'sub', left: { op: 'sub', left: { kind: 'field', key: 'nettoumsatz' }, right: { kind: 'field', key: 'variable_kosten' } }, right: { kind: 'field', key: 'fixe_kosten' } },
    '_gewinnmarge_prozent': { op: 'mul', left: { op: 'div', left: { op: 'sub', left: { op: 'sub', left: { kind: 'field', key: 'nettoumsatz' }, right: { kind: 'field', key: 'variable_kosten' } }, right: { kind: 'field', key: 'fixe_kosten' } }, right: { kind: 'field', key: 'nettoumsatz' } }, right: { kind: 'literal', value: 100 } },
    '_umlaufvermoegen_gesamt': { op: 'add', left: { op: 'add', left: { kind: 'field', key: 'zahlungsmittel' }, right: { kind: 'field', key: 'debitoren' } }, right: { kind: 'field', key: 'bestaende' } },
    '_vermoegen_gesamt': { op: 'add', left: { op: 'add', left: { op: 'add', left: { kind: 'field', key: 'zahlungsmittel' }, right: { kind: 'field', key: 'debitoren' } }, right: { kind: 'field', key: 'bestaende' } }, right: { kind: 'field', key: 'anlagevermoegen' } },
    '_roa_prozent': { op: 'mul', left: { op: 'div', left: { op: 'sub', left: { op: 'sub', left: { kind: 'field', key: 'nettoumsatz' }, right: { kind: 'field', key: 'variable_kosten' } }, right: { kind: 'field', key: 'fixe_kosten' } }, right: { op: 'add', left: { op: 'add', left: { op: 'add', left: { kind: 'field', key: 'zahlungsmittel' }, right: { kind: 'field', key: 'debitoren' } }, right: { kind: 'field', key: 'bestaende' } }, right: { kind: 'field', key: 'anlagevermoegen' } } }, right: { kind: 'literal', value: 100 } },
    '_roe_prozent': { op: 'mul', left: { op: 'div', left: { op: 'sub', left: { op: 'sub', left: { kind: 'field', key: 'nettoumsatz' }, right: { kind: 'field', key: 'variable_kosten' } }, right: { kind: 'field', key: 'fixe_kosten' } }, right: { op: 'add', left: { op: 'add', left: { kind: 'field', key: 'zahlungsmittel' }, right: { kind: 'field', key: 'debitoren' } }, right: { kind: 'field', key: 'bestaende' } } }, right: { kind: 'literal', value: 100 } },
    '_kostenquote_prozent': { op: 'mul', left: { op: 'div', left: { op: 'add', left: { kind: 'field', key: 'variable_kosten' }, right: { kind: 'field', key: 'fixe_kosten' } }, right: { kind: 'field', key: 'nettoumsatz' } }, right: { kind: 'literal', value: 100 } },
  },
};

// Build-time-populated field dependencies for MODUS-2 arrow functions in
// `computed`. The sub-agent leaves this empty; scripts/parse-formulas.mjs
// fills it after Step 0 by regex-extracting ctx.* calls from each function
// body. The dialog feeds these into classifyComputed so MODUS-2 entries get
// inline anchors instead of always landing in the aggregate section.
export const computedDeps: Record<string, string[]> = {};

// Build-time-populated applookup (ownKey → lookupKey) pairs found in MODUS-2
// arrow functions. Filled by scripts/parse-formulas.mjs from regex matches
// on `ctx.applookup('x','y')` and `ctx.applookupAny('x','y')`. The dialog
// merges this with MODUS-1 refs extracted at render time, so every numeric
// field the formula pulls from a selected lookup is surfaced as an inline
// hint next to the lookup combobox.
export const computedApplookupRefs: Record<string, {lookupKey: string}[]> = {};
