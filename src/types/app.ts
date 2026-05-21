// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
export type GeoLocation = { lat: number; long: number; info?: string };

export interface DupontKennzahlenbaum {
  record_id: string;
  createdat: string;
  updatedat: string | null;
  fields: {
    nettoumsatz?: number;
    variable_kosten?: number;
    fixe_kosten?: number;
    zahlungsmittel?: number;
    debitoren?: number;
    bestaende?: number;
    anlagevermoegen?: number;
    bezeichnung?: string;
  };
}

export const APP_IDS = {
  DUPONT_KENNZAHLENBAUM: '6a0f144dddf4b8fe1c96d892',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {};

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'dupont_kennzahlenbaum': {
    'nettoumsatz': 'number',
    'variable_kosten': 'number',
    'fixe_kosten': 'number',
    'zahlungsmittel': 'number',
    'debitoren': 'number',
    'bestaende': 'number',
    'anlagevermoegen': 'number',
    'bezeichnung': 'string/text',
  },
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateDupontKennzahlenbaum = StripLookup<DupontKennzahlenbaum['fields']>;