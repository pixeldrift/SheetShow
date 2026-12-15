import { askConfirm } from "../lib/ask";
import type { DesignItem, RecordRow } from "../types";
import type { Doc } from "../lib/document";
import { mapAllTemplates } from "../lib/document";
import type { SortState } from "../components/columnDrag";
import { ID, addColumn, blankRow, columnsOf, duplicateRows, keepOneRow, pasteGrid, removeColumn, renameColumn, reorderColumns, setCell, setIncluded, sortRows, toCsv } from "../lib/records";

type Options = {
  doc: { set: (update: (d: Doc) => Doc) => void };
  editRecords: (update: (rows: RecordRow[]) => RecordRow[], coalesce?: string) => void;
  records: RecordRow[];
  fields: string[];
  items: DesignItem[];
  fileName: string;
  setDataSort: (sort: SortState) => void;
};

/** Every edit the Data view can make to the records (cells, rows, columns, sorting, export); each one is a single undo step. */
export function useDataActions({ doc, editRecords, records, fields, items, fileName, setDataSort }: Options) {
  const idSet = (ids: string[]) => new Set(ids);
  return {
    onCell: (id: string, column: string, value: string) => editRecords((rows) => setCell(rows, id, column, value), `cell:${id}:${column}`),
    onInclude: (ids: string[], included: boolean) => editRecords((rows) => setIncluded(rows, idSet(ids), included)),
    onOnly: (ids: string[]) => editRecords((rows) => {
      const keep = idSet(ids);
      return setIncluded(setIncluded(rows, new Set(rows.filter((r) => !keep.has(r[ID])).map((r) => r[ID])), false), keep, true);
    }),
    onAddRow: () => editRecords((rows) => [...rows, blankRow(columnsOf(rows))]),
    onDuplicate: (ids: string[]) => editRecords((rows) => duplicateRows(rows, idSet(ids))),
    onDelete: (ids: string[]) => editRecords((rows) => keepOneRow(rows.filter((row) => !ids.includes(row[ID])), columnsOf(rows))),
    onAddColumn: () => {
      const name = window.prompt("New column name")?.trim();
      if (!name) return;
      if (fields.includes(name)) { window.alert(`There’s already a column called “${name}”.`); return; }
      editRecords((rows) => addColumn(rows, name));
    },
    onRenameColumn: (column: string) => {
      const name = window.prompt("Rename column", column)?.trim();
      if (!name || name === column) return;
      if (fields.includes(name)) { window.alert(`There’s already a column called “${name}”.`); return; }
      // One undo step: the column and everything linked to it in every template.
      doc.set((d) => ({ ...d, records: renameColumn(d.records, column, name), items: mapAllTemplates(d.items, { [column]: name }) }));
    },
    onDeleteColumn: async (column: string) => {
      const used = items.some((item) => item.field === column);
      if (await askConfirm({ title: `Delete the “${column}” column?`, message: used ? "Text linked to it will show “—”." : "Its values are removed from every record.", confirmLabel: "Delete", danger: true })) editRecords((rows) => removeColumn(rows, column));
    },
    onSort: (column: string, direction: 1 | -1) => { editRecords((rows) => sortRows(rows, column, direction)); setDataSort({ column, dir: direction }); },
    onReorderColumn: (column: string, target: string, after: boolean) => editRecords((rows) => reorderColumns(rows, column, target, after)),
    onPaste: (id: string, column: string, grid: string[][]) => editRecords((rows) => pasteGrid(rows, fields, id, column, grid)),
    onExport: () => {
      const link = document.createElement("a");
      link.href = URL.createObjectURL(new Blob([toCsv(records, fields)], { type: "text/csv" }));
      link.download = fileName.replace(/\.[^.]+$/, "") + "-edited.csv";
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    },
  };

}
