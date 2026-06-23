import {
  collection, addDoc, updateDoc, deleteDoc, doc,
  getDocs, query, orderBy, setDoc, getDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import type {
  Transaction, TransactionInput, UserProfile,
  CustomCategory, NetWorthItem, Investment, EMI,
} from "./types";

// ── User profile ────────────────────────────────────────────────────────────
export async function createUserProfile(userId: string, profile: UserProfile) {
  await setDoc(doc(db, "users", userId), profile, { merge: true });
}
export async function getUserProfile(userId: string): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, "users", userId));
  return snap.exists() ? (snap.data() as UserProfile) : null;
}
export async function updateUserProfile(userId: string, data: Partial<UserProfile>) {
  await updateDoc(doc(db, "users", userId), data as Record<string, unknown>);
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function cleanForFirestore(obj: unknown): unknown {
  if (Array.isArray(obj)) {
    return obj.map(cleanForFirestore).filter((v) => v !== undefined);
  }
  if (obj && typeof obj === "object") {
    return Object.fromEntries(
      Object.entries(obj as Record<string, unknown>)
        .filter(([, v]) => v !== undefined)
        .map(([k, v]) => [k, cleanForFirestore(v)])
    );
  }
  return obj;
}

// ── Transactions ─────────────────────────────────────────────────────────────
export async function getTransactions(userId: string): Promise<Transaction[]> {
  const q = query(collection(db, "users", userId, "transactions"), orderBy("date", "desc"));
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Transaction));
}
export async function addTransaction(userId: string, input: TransactionInput): Promise<Transaction> {
  const data = {
    date: input.date,
    type: input.type === "income" ? "income" : "expense",
    category: input.category ?? "Other",
    amount: Number(input.amount) || 0,
    paymentMode: input.paymentMode ?? "cash",
    description: input.description ?? "",
    currency: input.currency ?? "INR",
    receiptUrl: input.receiptUrl ?? null,
    isRecurring: input.isRecurring ?? false,
    recurringFrequency: input.recurringFrequency ?? null,
    tags: input.tags ?? [],
    userId,
    createdAt: new Date().toISOString(),
  };
  console.log("Saving transaction:", data);
  const safe = cleanForFirestore(data) as Record<string, unknown>;
  const ref = await addDoc(collection(db, "users", userId, "transactions"), safe);
  return { id: ref.id, ...data } as Transaction;
}
export async function updateTransaction(userId: string, txId: string, input: Partial<TransactionInput>) {
  // Build explicit safe data — same pattern as addTransaction, no undefined reaches Firestore
  const data: Record<string, unknown> = {
    date: input.date,
    type: input.type === "income" ? "income" : "expense",
    category: input.category ?? "Other",
    amount: Number(input.amount) || 0,
    paymentMode: input.paymentMode ?? "upi",
    description: input.description ?? "",
    currency: input.currency ?? "INR",
    isRecurring: input.isRecurring ?? false,
    recurringFrequency: input.recurringFrequency ?? null,
    tags: input.tags ?? [],
    receiptUrl: input.receiptUrl ?? null,
  };
  console.log("Updating transaction:", data);
  const safe = cleanForFirestore(data) as Record<string, unknown>;
  await updateDoc(doc(db, "users", userId, "transactions", txId), safe);
}
export async function deleteTransaction(userId: string, txId: string) {
  await deleteDoc(doc(db, "users", userId, "transactions", txId));
}

// ── Custom categories ────────────────────────────────────────────────────────
export async function getCustomCategories(userId: string): Promise<CustomCategory[]> {
  const snap = await getDocs(collection(db, "users", userId, "categories"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as CustomCategory));
}
export async function addCustomCategory(userId: string, cat: Omit<CustomCategory, "id">): Promise<CustomCategory> {
  const ref = await addDoc(collection(db, "users", userId, "categories"), cat);
  return { id: ref.id, ...cat };
}
export async function updateCustomCategory(userId: string, catId: string, data: Partial<CustomCategory>) {
  await updateDoc(doc(db, "users", userId, "categories", catId), data as Record<string, unknown>);
}
export async function deleteCustomCategory(userId: string, catId: string) {
  await deleteDoc(doc(db, "users", userId, "categories", catId));
}

// ── Net worth ────────────────────────────────────────────────────────────────
export async function getNetWorthItems(userId: string): Promise<NetWorthItem[]> {
  const snap = await getDocs(collection(db, "users", userId, "networth"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as NetWorthItem));
}
export async function addNetWorthItem(userId: string, item: Omit<NetWorthItem, "id">): Promise<NetWorthItem> {
  const ref = await addDoc(collection(db, "users", userId, "networth"), item);
  return { id: ref.id, ...item };
}
export async function updateNetWorthItem(userId: string, itemId: string, data: Partial<NetWorthItem>) {
  await updateDoc(doc(db, "users", userId, "networth", itemId), data as Record<string, unknown>);
}
export async function deleteNetWorthItem(userId: string, itemId: string) {
  await deleteDoc(doc(db, "users", userId, "networth", itemId));
}

// ── Investments ──────────────────────────────────────────────────────────────
export async function getInvestments(userId: string): Promise<Investment[]> {
  const snap = await getDocs(collection(db, "users", userId, "investments"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Investment));
}
export async function addInvestment(userId: string, item: Omit<Investment, "id">): Promise<Investment> {
  const ref = await addDoc(collection(db, "users", userId, "investments"), item);
  return { id: ref.id, ...item };
}
export async function updateInvestment(userId: string, itemId: string, data: Partial<Investment>) {
  await updateDoc(doc(db, "users", userId, "investments", itemId), data as Record<string, unknown>);
}
export async function deleteInvestment(userId: string, itemId: string) {
  await deleteDoc(doc(db, "users", userId, "investments", itemId));
}

// ── EMI / Subscriptions ──────────────────────────────────────────────────────
export async function getEMIs(userId: string): Promise<EMI[]> {
  const snap = await getDocs(collection(db, "users", userId, "emis"));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as EMI));
}
export async function addEMI(userId: string, item: Omit<EMI, "id">): Promise<EMI> {
  const ref = await addDoc(collection(db, "users", userId, "emis"), item);
  return { id: ref.id, ...item };
}
export async function updateEMI(userId: string, emiId: string, data: Partial<EMI>) {
  await updateDoc(doc(db, "users", userId, "emis", emiId), data as Record<string, unknown>);
}
export async function deleteEMI(userId: string, emiId: string) {
  await deleteDoc(doc(db, "users", userId, "emis", emiId));
}
