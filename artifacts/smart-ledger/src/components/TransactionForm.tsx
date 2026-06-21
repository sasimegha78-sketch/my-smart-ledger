import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "@/lib/firebase";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTransactions } from "@/context/TransactionContext";
import { useToast } from "@/hooks/use-toast";
import type { Transaction } from "@/lib/types";
import {
  BUILTIN_INCOME_CATEGORIES, BUILTIN_EXPENSE_CATEGORIES,
  PAYMENT_MODES, CURRENCIES,
} from "@/lib/types";
import { Paperclip, RefreshCw, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const schema = z.object({
  date: z.string().min(1),
  type: z.enum(["income", "expense"]),
  category: z.string().min(1),
  amount: z.coerce.number().positive(),
  paymentMode: z.enum(["cash", "upi", "bank", "card"]),
  description: z.string().min(1),
  currency: z.string().default("INR"),
  isRecurring: z.boolean().default(false),
  recurringFrequency: z.enum(["daily", "weekly", "monthly", "yearly"]).optional(),
});

type FormData = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onClose: () => void;
  editTransaction?: Transaction | null;
  customCategories?: { id: string; name: string; type: string }[];
}

export default function TransactionForm({ open, onClose, editTransaction, customCategories = [] }: Props) {
  const { add, update } = useTransactions();
  const { user } = useAuth();
  const { toast } = useToast();
  const [txType, setTxType] = useState<"income" | "expense">("expense");
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string>("");
  const [uploading, setUploading] = useState(false);

  const { register, handleSubmit, setValue, watch, reset, formState: { errors, isSubmitting } } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      date: new Date().toISOString().split("T")[0],
      type: "expense", paymentMode: "upi", currency: "INR", isRecurring: false,
    },
  });

  const watchedType = watch("type");
  const watchedRecurring = watch("isRecurring");

  useEffect(() => {
    if (editTransaction) {
      reset({
        date: editTransaction.date, type: editTransaction.type,
        category: editTransaction.category, amount: editTransaction.amount,
        paymentMode: editTransaction.paymentMode, description: editTransaction.description,
        currency: editTransaction.currency ?? "INR",
        isRecurring: editTransaction.isRecurring ?? false,
        recurringFrequency: editTransaction.recurringFrequency,
      });
      setTxType(editTransaction.type);
      setReceiptPreview(editTransaction.receiptUrl ?? "");
    } else {
      reset({
        date: new Date().toISOString().split("T")[0],
        type: "expense", category: "", amount: undefined as unknown as number,
        paymentMode: "upi", currency: "INR", isRecurring: false,
      });
      setTxType("expense");
      setReceiptFile(null);
      setReceiptPreview("");
    }
  }, [editTransaction, open, reset]);

  useEffect(() => { setTxType(watchedType); }, [watchedType]);

  const incomeCategories = [
    ...BUILTIN_INCOME_CATEGORIES,
    ...customCategories.filter((c) => c.type === "income").map((c) => ({ value: c.id, label: c.name })),
  ];
  const expenseCategories = [
    ...BUILTIN_EXPENSE_CATEGORIES,
    ...customCategories.filter((c) => c.type === "expense").map((c) => ({ value: c.id, label: c.name })),
  ];
  const categories = txType === "income" ? incomeCategories : expenseCategories;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setReceiptFile(file);
    setReceiptPreview(URL.createObjectURL(file));
  };

  const onSubmit = async (data: FormData) => {
    try {
      let receiptUrl = editTransaction?.receiptUrl ?? "";
      if (receiptFile && user) {
        setUploading(true);
        const storageRef = ref(storage, `users/${user.uid}/receipts/${Date.now()}-${receiptFile.name}`);
        await uploadBytes(storageRef, receiptFile);
        receiptUrl = await getDownloadURL(storageRef);
        setUploading(false);
      }

      const input = {
        date: data.date,
        type: (data.type === "income" ? "income" : "expense") as "income" | "expense",
        category: data.category ?? "Other",
        amount: Number(data.amount) || 0,
        paymentMode: (data.paymentMode ?? "cash") as "cash" | "upi" | "bank" | "card",
        description: data.description ?? "",
        currency: data.currency ?? "INR",
        isRecurring: data.isRecurring ?? false,
        recurringFrequency: data.recurringFrequency ?? null,
        tags: [],
        receiptUrl: receiptUrl || null,
      };
      if (editTransaction) {
        await update(editTransaction.id, input);
        toast({ title: "Transaction updated" });
      } else {
        await add(input);
        toast({ title: "Transaction added" });
      }
      onClose();
    } catch (err) {
      setUploading(false);
      toast({ title: "Error", description: String(err), variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{editTransaction ? "Edit Transaction" : "Add Transaction"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
          {/* Type toggle */}
          <div>
            <Label className="text-sm text-muted-foreground">Type</Label>
            <div className="flex mt-1 rounded-xl overflow-hidden border border-border">
              {(["income", "expense"] as const).map((t) => (
                <button key={t} type="button"
                  onClick={() => { setValue("type", t); setValue("category", ""); }}
                  className={`flex-1 py-2 text-sm font-medium transition-colors capitalize ${
                    watchedType === t
                      ? t === "income" ? "bg-emerald-500 text-white" : "bg-red-500 text-white"
                      : "bg-background text-muted-foreground hover:bg-muted"
                  }`}
                >{t}</button>
              ))}
            </div>
            <input type="hidden" {...register("type")} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-sm text-muted-foreground">Date</Label>
              <Input type="date" {...register("date")} className="mt-1" />
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Amount</Label>
              <Input type="number" step="0.01" placeholder="0.00" {...register("amount")} className="mt-1" />
              {errors.amount && <p className="text-xs text-red-500 mt-1">Valid amount required</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-sm text-muted-foreground">Category</Label>
              <Select onValueChange={(v) => setValue("category", v)} defaultValue={editTransaction?.category}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  {categories.map((c) => (
                    <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {errors.category && <p className="text-xs text-red-500 mt-1">Required</p>}
            </div>
            <div>
              <Label className="text-sm text-muted-foreground">Currency</Label>
              <Select onValueChange={(v) => setValue("currency", v)} defaultValue={editTransaction?.currency ?? "INR"}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CURRENCIES.map((c) => (
                    <SelectItem key={c.code} value={c.code}>{c.symbol} {c.code}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <Label className="text-sm text-muted-foreground">Payment Mode</Label>
            <Select onValueChange={(v) => setValue("paymentMode", v as "cash" | "upi" | "bank" | "card")} defaultValue={editTransaction?.paymentMode ?? "upi"}>
              <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
              <SelectContent>
                {PAYMENT_MODES.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-sm text-muted-foreground">Description</Label>
            <Input placeholder="e.g. Grocery at D-Mart" {...register("description")} className="mt-1" />
            {errors.description && <p className="text-xs text-red-500 mt-1">Required</p>}
          </div>

          {/* Recurring */}
          <div className="flex items-center gap-3 py-1">
            <input type="checkbox" id="recurring" {...register("isRecurring")} className="rounded" />
            <Label htmlFor="recurring" className="text-sm text-muted-foreground flex items-center gap-1 cursor-pointer">
              <RefreshCw className="w-3.5 h-3.5" /> Recurring transaction
            </Label>
          </div>
          {watchedRecurring && (
            <div>
              <Label className="text-sm text-muted-foreground">Frequency</Label>
              <Select onValueChange={(v) => setValue("recurringFrequency", v as "daily" | "weekly" | "monthly" | "yearly")} defaultValue="monthly">
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {(["daily","weekly","monthly","yearly"] as const).map((f) => (
                    <SelectItem key={f} value={f}>{f.charAt(0).toUpperCase() + f.slice(1)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Receipt upload */}
          <div>
            <Label className="text-sm text-muted-foreground">Attach Receipt / Bill</Label>
            <div className="mt-1 flex items-center gap-2">
              <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-border rounded-xl text-xs text-muted-foreground cursor-pointer hover:bg-muted transition-colors">
                <Paperclip className="w-3.5 h-3.5" />
                {receiptFile ? receiptFile.name : "Upload image"}
                <input type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
              </label>
              {receiptPreview && (
                <div className="relative">
                  <img src={receiptPreview} alt="receipt" className="w-10 h-10 object-cover rounded-lg border" />
                  <button type="button" onClick={() => { setReceiptFile(null); setReceiptPreview(""); }}
                    className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center">
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
            <Button type="submit" disabled={isSubmitting || uploading}
              className={`flex-1 text-white ${txType === "income" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-500 hover:bg-red-600"}`}>
              {(isSubmitting || uploading) ? "Saving..." : editTransaction ? "Update" : "Add"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
