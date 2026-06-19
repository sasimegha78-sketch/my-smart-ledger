import {
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDocs,
  query,
  where,
  orderBy,
  setDoc,
  getDoc,
} from "firebase/firestore";
import { db } from "./firebase";
import type { Transaction, TransactionInput, UserProfile } from "./types";

export async function createUserProfile(
  userId: string,
  profile: UserProfile
): Promise<void> {
  await setDoc(doc(db, "users", userId), profile);
}

export async function getUserProfile(
  userId: string
): Promise<UserProfile | null> {
  const snap = await getDoc(doc(db, "users", userId));
  if (snap.exists()) return snap.data() as UserProfile;
  return null;
}

export async function getTransactions(userId: string): Promise<Transaction[]> {
  const q = query(
    collection(db, "users", userId, "transactions"),
    orderBy("date", "desc")
  );
  const snap = await getDocs(q);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Transaction));
}

export async function addTransaction(
  userId: string,
  input: TransactionInput
): Promise<Transaction> {
  const data = {
    ...input,
    userId,
    createdAt: new Date().toISOString(),
  };
  const ref = await addDoc(
    collection(db, "users", userId, "transactions"),
    data
  );
  return { id: ref.id, ...data } as Transaction;
}

export async function updateTransaction(
  userId: string,
  transactionId: string,
  input: Partial<TransactionInput>
): Promise<void> {
  await updateDoc(
    doc(db, "users", userId, "transactions", transactionId),
    input
  );
}

export async function deleteTransaction(
  userId: string,
  transactionId: string
): Promise<void> {
  await deleteDoc(doc(db, "users", userId, "transactions", transactionId));
}
