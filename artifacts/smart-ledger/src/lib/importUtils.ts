import type { Transaction, TransactionInput } from "./types";

// ── Types ────────────────────────────────────────────────────────────────────

export interface ParsedRow {
  id: string;                    // temp client ID for selection tracking
  date: string;                  // YYYY-MM-DD
  description: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  paymentMode: "upi" | "bank" | "cash" | "card";
  rawDate: string;               // original string from CSV
  rawAmount: string;
  selected: boolean;
  duplicate: boolean;
  duplicateReason?: string;
}

export interface CsvParseResult {
  rows: ParsedRow[];
  errors: string[];
  detectedBank?: string;
}

// ── Category suggester ───────────────────────────────────────────────────────

const CATEGORY_RULES: Array<{ keywords: string[]; category: string }> = [
  { keywords: ["zomato", "swiggy", "dominos", "pizza", "burger", "mcdonalds", "kfc", "cafe", "restaurant", "dining", "food", "blinkit", "zepto", "instamart", "grocer"], category: "food" },
  { keywords: ["ola", "uber", "rapido", "petrol", "fuel", "diesel", "metro", "irctc", "makemytrip", "goibibo", "airline", "flight", "bus", "train", "railway", "cab", "taxi", "ola cab"], category: "transport" },
  { keywords: ["amazon", "flipkart", "myntra", "ajio", "meesho", "nykaa", "shopping", "mall", "store", "market", "retail", "bigbasket"], category: "shopping" },
  { keywords: ["electricity", "water", "gas", "broadband", "internet", "jio", "airtel", "vi ", "vodafone", "mobile recharge", "recharge", "insurance", "lic", "premium", "bbps", "bill pay"], category: "bills" },
  { keywords: ["school fee", "college fee", "university", "tuition", "course", "udemy", "coursera", "byjus", "unacademy", "education", "admission"], category: "education" },
  { keywords: ["pharmacy", "medical", "hospital", "clinic", "doctor", "medicine", "health", "apollo", "medplus", "1mg", "netmeds", "diagnostic"], category: "health" },
  { keywords: ["netflix", "amazon prime", "hotstar", "disney", "spotify", "youtube premium", "movie", "cinema", "pvr", "inox", "bookmyshow", "gaming"], category: "entertainment" },
  { keywords: ["salary", "stipend", "payroll", "wage"], category: "salary" },
  { keywords: ["interest", "dividend", "mutual fund", "sip", "stock", "equity", "return"], category: "investment" },
  { keywords: ["rent", "pg rent", "house rent", "accommodation"], category: "rent" },
  { keywords: ["hotel", "resort", "airbnb", "travel", "tour", "holiday", "trip"], category: "travel" },
];

export function suggestCategory(description: string): string {
  const lower = description.toLowerCase();
  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((k) => lower.includes(k))) {
      return rule.category;
    }
  }
  // UPI transfers
  if (/upi|neft|rtgs|imps|transfer/i.test(lower)) return "other_expense";
  return "other_expense";
}

// ── Date parser ──────────────────────────────────────────────────────────────

export function parseDate(raw: string): string {
  const cleaned = raw.trim().replace(/\//g, "-");

  // DD-MM-YYYY or DD-MM-YY
  const dmy = cleaned.match(/^(\d{1,2})-(\d{1,2})-(\d{2,4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    const year = y.length === 2 ? `20${y}` : y;
    return `${year}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  // YYYY-MM-DD (already ISO)
  if (/^\d{4}-\d{2}-\d{2}$/.test(cleaned)) return cleaned;

  // MM-DD-YYYY
  const mdy = cleaned.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (mdy) {
    const [, m, d, y] = mdy;
    return `${y}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
  }

  // Try JS Date parse as fallback
  const parsed = new Date(raw);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().split("T")[0];
  }

  return raw; // give back raw if all else fails
}

// ── Amount parser ────────────────────────────────────────────────────────────

export function parseAmount(raw: string): number {
  if (!raw || raw.trim() === "" || raw.trim() === "-") return 0;
  const cleaned = raw.replace(/[₹$,\s]/g, "").trim();
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : Math.abs(num);
}

// ── CSV parser ───────────────────────────────────────────────────────────────

function detectBank(headers: string[]): string {
  const h = headers.join(" ").toLowerCase();
  if (h.includes("narration") && h.includes("chq")) return "HDFC";
  if (h.includes("particulars") && h.includes("chqno")) return "Axis";
  if (h.includes("ref no") && h.includes("value date")) return "ICICI/SBI";
  if (h.includes("tran id") || h.includes("transaction id")) return "Generic";
  return "Generic";
}

function parseCSVLine(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

// Try to find a column index by matching multiple possible header names
function findCol(headers: string[], ...candidates: string[]): number {
  const lower = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]/g, ""));
  for (const c of candidates) {
    const idx = lower.findIndex((h) => h.includes(c.toLowerCase().replace(/[^a-z0-9]/g, "")));
    if (idx !== -1) return idx;
  }
  return -1;
}

export function parseCSV(text: string): CsvParseResult {
  const lines = text
    .split("\n")
    .map((l) => l.replace(/\r/g, "").trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return { rows: [], errors: ["File appears to be empty or has only a header row."] };
  }

  // Find the header row (first row with date/amount-like words)
  let headerIdx = 0;
  for (let i = 0; i < Math.min(10, lines.length); i++) {
    const lower = lines[i].toLowerCase();
    if (lower.includes("date") || lower.includes("amount") || lower.includes("debit") || lower.includes("credit")) {
      headerIdx = i;
      break;
    }
  }

  const headers = parseCSVLine(lines[headerIdx]);
  const bank = detectBank(headers);

  // Detect column indices
  const dateCol    = findCol(headers, "date", "txn date", "tran date", "transaction date", "value date");
  const descCol    = findCol(headers, "narration", "particulars", "description", "details", "remarks", "tran remarks");
  const debitCol   = findCol(headers, "withdrawal", "debit", "dr", "withdrawal amt", "debitamount");
  const creditCol  = findCol(headers, "deposit", "credit", "cr", "deposit amt", "creditamount");
  const amountCol  = findCol(headers, "amount", "txn amount", "transaction amount");
  const balanceCol = findCol(headers, "balance", "closing balance", "available balance");
  const refCol     = findCol(headers, "ref", "chq", "reference", "utr", "tran id", "transaction id");

  const errors: string[] = [];

  if (dateCol === -1) errors.push("Could not find a Date column. Please ensure the CSV has a date column.");
  if (descCol === -1) errors.push("Could not find a Description/Narration column.");
  if (debitCol === -1 && creditCol === -1 && amountCol === -1) {
    errors.push("Could not find Amount/Debit/Credit columns.");
  }

  if (errors.length > 0) return { rows: [], errors, detectedBank: bank };

  const rows: ParsedRow[] = [];
  let skipped = 0;

  for (let i = headerIdx + 1; i < lines.length; i++) {
    const cols = parseCSVLine(lines[i]);
    if (cols.length < 2) { skipped++; continue; }

    const rawDate = dateCol !== -1 ? (cols[dateCol] ?? "") : "";
    if (!rawDate) { skipped++; continue; }

    const rawDesc = descCol !== -1 ? (cols[descCol] ?? "") : "";
    const rawDebit  = debitCol  !== -1 ? (cols[debitCol]  ?? "") : "";
    const rawCredit = creditCol !== -1 ? (cols[creditCol] ?? "") : "";
    const rawAmount = amountCol !== -1 ? (cols[amountCol] ?? "") : "";

    const debitAmt  = parseAmount(rawDebit);
    const creditAmt = parseAmount(rawCredit);
    const singleAmt = parseAmount(rawAmount);

    let amount = 0;
    let type: "income" | "expense" = "expense";

    if (debitAmt > 0 || creditAmt > 0) {
      if (debitAmt > 0) { amount = debitAmt; type = "expense"; }
      else              { amount = creditAmt; type = "income"; }
    } else if (singleAmt > 0) {
      // Some CSVs use a single amount column with + / - sign in description
      amount = singleAmt;
      const sign = rawAmount.trim().startsWith("-") || rawDesc.toLowerCase().includes("dr") ? "expense" : "income";
      type = sign;
    }

    if (amount <= 0) { skipped++; continue; }

    const date        = parseDate(rawDate);
    const description = rawDesc.replace(/\s+/g, " ").trim();
    const category    = suggestCategory(description);
    const refNo       = refCol !== -1 ? (cols[refCol] ?? "") : "";

    // Detect UPI payments
    const isUpi = /upi|gpay|phonepe|paytm|bhim/i.test(description);
    const paymentMode: ParsedRow["paymentMode"] = isUpi ? "upi" : "bank";

    rows.push({
      id: `import-${i}-${Date.now()}`,
      date,
      description: description || "Bank transaction",
      amount,
      type,
      category,
      paymentMode,
      rawDate,
      rawAmount: debitAmt > 0 ? rawDebit : creditAmt > 0 ? rawCredit : rawAmount,
      selected: true,
      duplicate: false,
      duplicateReason: refNo ? `Ref: ${refNo}` : undefined,
    });
  }

  if (skipped > 0) {
    errors.push(`${skipped} rows skipped (empty, header, or zero-amount).`);
  }

  return { rows, errors, detectedBank: bank };
}

// ── Duplicate detection ──────────────────────────────────────────────────────

export function markDuplicates(parsed: ParsedRow[], existing: Transaction[]): ParsedRow[] {
  return parsed.map((row) => {
    const dup = existing.find(
      (t) =>
        t.date === row.date &&
        Math.abs(t.amount - row.amount) < 0.01 &&
        (
          t.description?.toLowerCase().slice(0, 30) ===
          row.description?.toLowerCase().slice(0, 30)
        )
    );
    if (dup) {
      return {
        ...row,
        duplicate: true,
        duplicateReason: `Matches existing: ₹${dup.amount} on ${dup.date}`,
        selected: false,  // deselect duplicates by default
      };
    }
    return row;
  });
}

// ── Convert ParsedRow → TransactionInput ────────────────────────────────────

export function toTransactionInput(row: ParsedRow): TransactionInput {
  return {
    date: row.date,
    type: row.type,
    category: row.category,
    amount: row.amount,
    paymentMode: row.paymentMode,
    description: row.description,
    currency: "INR",
    isRecurring: false,
    recurringFrequency: null,
    tags: ["imported"],
    receiptUrl: null,
  };
}

// ── OCR keyword extractor for screenshot text ────────────────────────────────

export function extractFromText(text: string): Partial<{
  amount: number;
  date: string;
  receiver: string;
  upiId: string;
  transactionId: string;
  description: string;
}> {
  const result: ReturnType<typeof extractFromText> = {};

  // Amount: ₹1,234.56 or Rs 1234 or INR 500
  const amtMatch = text.match(/(?:₹|rs\.?|inr)\s*([0-9,]+(?:\.[0-9]{1,2})?)/i);
  if (amtMatch) result.amount = parseAmount(amtMatch[1]);

  // Date patterns
  const dateMatch = text.match(/(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4})/);
  if (dateMatch) result.date = parseDate(dateMatch[1]);

  // UPI ID
  const upiMatch = text.match(/([a-zA-Z0-9._-]+@[a-zA-Z0-9]+)/);
  if (upiMatch) result.upiId = upiMatch[1];

  // Transaction ID (12+ digit number)
  const txnMatch = text.match(/(?:txn|transaction|ref|utr)[^0-9]*([0-9]{8,})/i);
  if (txnMatch) result.transactionId = txnMatch[1];

  // Receiver name: "Paid to X" or "Sent to X"
  const toMatch = text.match(/(?:paid to|sent to|to)\s+([A-Z][a-zA-Z\s]{2,30})/i);
  if (toMatch) result.receiver = toMatch[1].trim();

  return result;
}
