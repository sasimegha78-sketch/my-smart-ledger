export type TransactionType = "income" | "expense";

export type PaymentMode = "cash" | "upi" | "bank" | "card";

export type Category =
  | "salary"
  | "freelance"
  | "investment"
  | "gift"
  | "other_income"
  | "food"
  | "transport"
  | "shopping"
  | "entertainment"
  | "health"
  | "education"
  | "bills"
  | "rent"
  | "travel"
  | "other_expense";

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
}

export interface TransactionInput {
  date: string;
  type: TransactionType;
  category: Category;
  amount: number;
  paymentMode: PaymentMode;
  description: string;
}

export interface UserProfile {
  name: string;
  email: string;
  createdAt: string;
}

export const INCOME_CATEGORIES: { value: Category; label: string }[] = [
  { value: "salary", label: "Salary" },
  { value: "freelance", label: "Freelance" },
  { value: "investment", label: "Investment" },
  { value: "gift", label: "Gift" },
  { value: "other_income", label: "Other Income" },
];

export const EXPENSE_CATEGORIES: { value: Category; label: string }[] = [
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

export const ALL_CATEGORIES = [...INCOME_CATEGORIES, ...EXPENSE_CATEGORIES];

export const PAYMENT_MODES: { value: PaymentMode; label: string }[] = [
  { value: "cash", label: "Cash" },
  { value: "upi", label: "UPI" },
  { value: "bank", label: "Bank Transfer" },
  { value: "card", label: "Card" },
];

export const getCategoryLabel = (cat: Category): string => {
  return ALL_CATEGORIES.find((c) => c.value === cat)?.label ?? cat;
};
