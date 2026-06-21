export type TransactionType = "income" | "expense";
export type PaymentMode = "cash" | "upi" | "bank" | "card";
export type RecurringFrequency = "daily" | "weekly" | "monthly" | "yearly";

export type BuiltinCategory =
  | "salary" | "freelance" | "investment" | "gift" | "other_income"
  | "food" | "transport" | "shopping" | "entertainment" | "health"
  | "education" | "bills" | "rent" | "travel" | "other_expense";

export type Category = string; // now open — supports custom categories too

export interface Transaction {
  id: string;
  date: string;
  type: TransactionType;
  category: Category;
  amount: number;
  paymentMode: PaymentMode;
  description: string;
  createdAt: string;
  userId: string;
  currency?: string;
  receiptUrl?: string | null;
  isRecurring?: boolean;
  recurringFrequency?: RecurringFrequency | null;
  tags?: string[] | null;
}

export interface TransactionInput {
  date: string;
  type: TransactionType;
  category: Category;
  amount: number;
  paymentMode: PaymentMode;
  description: string;
  currency?: string;
  receiptUrl?: string | null;
  isRecurring?: boolean;
  recurringFrequency?: RecurringFrequency | null;
  tags?: string[] | null;
}

export interface CustomCategory {
  id: string;
  name: string;
  type: TransactionType;
  icon?: string;
  color?: string;
  createdAt: string;
}

export interface NetWorthItem {
  id: string;
  name: string;
  value: number;
  kind: "asset" | "liability";
  category: string;
  note?: string;
  updatedAt: string;
}

export interface Investment {
  id: string;
  name: string;
  type: "fd" | "stocks" | "mutual_fund" | "ppf" | "nps" | "gold" | "crypto" | "other";
  investedAmount: number;
  currentValue: number;
  startDate: string;
  maturityDate?: string;
  interestRate?: number;
  note?: string;
  createdAt: string;
}

export interface EMI {
  id: string;
  name: string;
  type: "emi" | "subscription";
  amount: number;
  dueDate: number; // day of month 1-31
  totalInstallments?: number;
  paidInstallments?: number;
  category: string;
  isActive: boolean;
  note?: string;
  createdAt: string;
}

export interface UserProfile {
  name: string;
  email: string;
  createdAt: string;
  baseCurrency?: string;
  pinEnabled?: boolean;
}

export const BUILTIN_INCOME_CATEGORIES: { value: BuiltinCategory; label: string }[] = [
  { value: "salary", label: "Salary" },
  { value: "freelance", label: "Freelance" },
  { value: "investment", label: "Investment Return" },
  { value: "gift", label: "Gift" },
  { value: "other_income", label: "Other Income" },
];

export const BUILTIN_EXPENSE_CATEGORIES: { value: BuiltinCategory; label: string }[] = [
  { value: "food", label: "Food & Dining" },
  { value: "transport", label: "Transport" },
  { value: "shopping", label: "Shopping" },
  { value: "entertainment", label: "Entertainment" },
  { value: "health", label: "Health" },
  { value: "education", label: "Education" },
  { value: "bills", label: "Bills & Utilities" },
  { value: "rent", label: "Rent" },
  { value: "travel", label: "Travel" },
  { value: "other_expense", label: "Other Expense" },
];

// Keep old exports for backward compatibility
export const INCOME_CATEGORIES = BUILTIN_INCOME_CATEGORIES;
export const EXPENSE_CATEGORIES = BUILTIN_EXPENSE_CATEGORIES;
export const ALL_CATEGORIES = [...BUILTIN_INCOME_CATEGORIES, ...BUILTIN_EXPENSE_CATEGORIES];

export const PAYMENT_MODES: { value: PaymentMode; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank", label: "Bank Transfer" },
  { value: "card", label: "Card" },
];

export const CURRENCIES = [
  { code: "INR", symbol: "₹", name: "Indian Rupee" },
  { code: "USD", symbol: "$", name: "US Dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British Pound" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen" },
  { code: "SGD", symbol: "S$", name: "Singapore Dollar" },
  { code: "AED", symbol: "د.إ", name: "UAE Dirham" },
];

export type VaultDocumentCategory = "Aadhaar" | "PAN" | "Education" | "Bank" | "Bills" | "Receipts" | "Other";
export type VaultDocumentFileType = "PDF" | "Image" | "Other";

export interface VaultDocument {
  id: string;
  name: string;
  category: VaultDocumentCategory;
  type: VaultDocumentFileType;
  fileUrl: string;
  storagePath: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  notes: string;
  uploadedAt: string;
  updatedAt: string;
  userId: string;
}

export const VAULT_CATEGORIES: VaultDocumentCategory[] = [
  "Aadhaar", "PAN", "Education", "Bank", "Bills", "Receipts", "Other",
];

export const getCategoryLabel = (cat: Category): string => {
  return ALL_CATEGORIES.find((c) => c.value === cat)?.label ?? cat;
};

export const NET_WORTH_ASSET_CATEGORIES = [
  "Bank Account", "Cash", "Fixed Deposit", "Stocks", "Mutual Funds",
  "Real Estate", "Gold", "Vehicle", "PPF/NPS", "Other Asset",
];
export const NET_WORTH_LIABILITY_CATEGORIES = [
  "Home Loan", "Car Loan", "Personal Loan", "Credit Card", "Education Loan", "Other Liability",
];

export const INVESTMENT_TYPES: { value: Investment["type"]; label: string }[] = [
  { value: "fd", label: "Fixed Deposit" },
  { value: "stocks", label: "Stocks / Equity" },
  { value: "mutual_fund", label: "Mutual Fund" },
  { value: "ppf", label: "PPF" },
  { value: "nps", label: "NPS" },
  { value: "gold", label: "Gold" },
  { value: "crypto", label: "Crypto" },
  { value: "other", label: "Other" },
];
