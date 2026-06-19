import * as XLSX from "xlsx";
import type { Transaction } from "./types";
import { getCategoryLabel } from "./types";
import { formatDate } from "./utils";

export function exportToExcel(transactions: Transaction[]) {
  const rows = transactions.map((t) => ({
    Date: formatDate(t.date),
    Type: t.type === "income" ? "Income" : "Expense",
    Description: t.description,
    Category: getCategoryLabel(t.category),
    "Payment Mode": t.paymentMode.toUpperCase(),
    Credit: t.type === "income" ? t.amount : "",
    Debit: t.type === "expense" ? t.amount : "",
    Currency: t.currency ?? "INR",
    Recurring: t.isRecurring ? (t.recurringFrequency ?? "yes") : "no",
  }));

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = [
    { wch: 14 }, { wch: 10 }, { wch: 30 }, { wch: 18 },
    { wch: 14 }, { wch: 14 }, { wch: 14 }, { wch: 8 }, { wch: 10 },
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Transactions");
  XLSX.writeFile(wb, "smart-ledger-transactions.xlsx");
}
