/**
 * The contract between SheetShow's design engine and whatever hosts it.
 * Nothing here depends on React, the browser, a database, a sign-in system or SheetShow's own storage.
 * A host supplies a RecordSource and gets back validation reports, resolved text and (later) rendered output.
 */

/** One field a host's data offers (a column, a property, a form value…). */
export type FieldDefinition = {
  /** The key used to read the value from a record. */
  name: string;
  /** What to call it on screen when it differs from the key. */
  label?: string;
  /** "image" fields hold a picture file name, address or key; everything else is text. */
  kind?: "text" | "image" | "number" | "date";
};

/** One record: field name → value. Values are plain text; the host formats numbers and dates the way it wants them to print. */
export type RecordValues = Record<string, string>;

/**
 * Where records come from. Implement this over an array, a database query, a REST endpoint's cache…
 * Calls must be cheap and synchronous: load or page the data before handing it over.
 */
export interface RecordSource {
  fields(): FieldDefinition[];
  count(): number;
  /** The record at `index` (0-based), in the order they should print. */
  record(index: number): RecordValues;
  /** Optional: tells the engine when records or fields changed, so previews and reports refresh. Returns an unsubscribe function. */
  subscribe?(listener: () => void): () => void;
}

/** Design field → source field (or null when nothing matches). Keys are the names the design was written with. */
export type FieldMap = Record<string, string | null>;

export type IssueSeverity = "error" | "warning";
export type IssueCode =
  /** The design uses a field the data does not have. */
  | "missing-field"
  /** A design field has no counterpart in the data and no mapping. */
  | "unmapped-field"
  /** Text will not fit its box for some record. */
  | "text-overflow"
  /** Text runs outside its box (with "clip" or "truncate" it is cut, otherwise it spills). */
  | "text-truncated"
  /** The data has no records. */
  | "no-records";

/** A problem worth showing to a person, in the words the interface uses. */
export type ValidationIssue = {
  code: IssueCode;
  severity: IssueSeverity;
  message: string;
  /** The design field involved. */
  field?: string;
  /** The object involved, by its id. */
  itemId?: string;
  /** The first record where it happens (0-based). */
  recordIndex?: number;
};

export type ValidationReport = {
  ok: boolean;
  issues: ValidationIssue[];
  /** Every field the design reads, so a host can tell users what to provide. */
  fieldsUsed: string[];
};
