import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { Transaction } from "./types";
import { getCategoryLabel } from "./types";
import { formatCurrency, formatDate } from "./utils";

export function exportToPDF(transactions: Transaction[], title = "My Smart Ledger – Transactions") {
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.setTextColor(16, 185, 129); // emerald-500
  doc.text("My Smart Ledger", 14, 18);

  doc.setFontSize(11);
  doc.setTextColor(100);
  doc.text(title, 14, 26);
  doc.text(`Generated: ${new Date().toLocaleDateString("en-IN")}`, 14, 32);

  const rows = transactions.map((t) => [
    formatDate(t.date),
    t.description,
    getCategoryLabel(t.category),
    t.paymentMode.toUpperCase(),
    t.type === "income" ? formatCurrency(t.amount) : "",
    t.type === "expense" ? formatCurrency(t.amount) : "",
  ]);

  autoTable(doc, {
    startY: 38,
    head: [["Date", "Description", "Category", "Mode", "Credit", "Debit"]],
    body: rows,
    headStyles: { fillColor: [16, 185, 129], textColor: 255, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [245, 250, 247] },
    styles: { fontSize: 9, cellPadding: 3 },
    columnStyles: {
      0: { cellWidth: 22 },
      4: { halign: "right", textColor: [5, 150, 105] },
      5: { halign: "right", textColor: [239, 68, 68] },
    },
  });

  doc.save("smart-ledger-transactions.pdf");
}
