import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTransactions } from "@/context/TransactionContext";
import { useToast } from "@/hooks/use-toast";
import type { Transaction } from "@/lib/types";
import {
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  PAYMENT_MODES,
} from "@/lib/types";

const schema = z.object({
  date: z.string().min(1),
  type: z.enum(["income", "expense"]),
  category: z.string().min(1),
  amount: z.coerce.number().positive(),
  paymentMode: z.enum(["cash", "upi", "bank", "card"]),
  description: z.string().min(1),
});

type FormData = z.infer<typeof schema>;

interface Props {
  open: boolean;
  onClose: () => void;
  editTransaction?: Transaction | null;
}

export default function TransactionForm({ open, onClose, editTransaction }: Props) {
  const { add, update } = useTransactions();
  const { toast } = useToast();
  const [txType, setTxType] = useState<"income" | "expense">("expense");

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      date: new Date().toISOString().split("T")[0],
      type: "expense",
      paymentMode: "upi",
      description: "",
    },
  });

  const watchedType = watch("type");

  useEffect(() => {
    if (editTransaction) {
      reset({
        date: editTransaction.date,
        type: editTransaction.type,
        category: editTransaction.category,
        amount: editTransaction.amount,
        paymentMode: editTransaction.paymentMode,
        description: editTransaction.description,
      });
      setTxType(editTransaction.type);
    } else {
      reset({
        date: new Date().toISOString().split("T")[0],
        type: "expense",
        category: "",
        amount: undefined,
        paymentMode: "upi",
        description: "",
      });
      setTxType("expense");
    }
  }, [editTransaction, open, reset]);

  useEffect(() => {
    setTxType(watchedType);
  }, [watchedType]);

  const categories = txType === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const onSubmit = async (data: FormData) => {
    try {
      const input = {
        ...data,
        type: data.type as "income" | "expense",
        category: data.category as Parameters<typeof add>[0]["category"],
        paymentMode: data.paymentMode as "cash" | "upi" | "bank" | "card",
      };
      if (editTransaction) {
        await update(editTransaction.id, input);
        toast({ title: "Transaction updated" });
      } else {
        await add(input);
        toast({ title: "Transaction added" });
      }
      onClose();
    } catch {
      toast({ title: "Error", description: "Failed to save transaction", variant: "destructive" });
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editTransaction ? "Edit Transaction" : "Add Transaction"}</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Type toggle */}
          <div>
            <Label className="text-sm text-slate-600">Transaction Type</Label>
            <div className="flex mt-1 rounded-xl overflow-hidden border border-slate-200">
              {(["income", "expense"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setValue("type", t);
                    setValue("category", "");
                  }}
                  className={`flex-1 py-2 text-sm font-medium transition-colors capitalize ${
                    watchedType === t
                      ? t === "income"
                        ? "bg-emerald-500 text-white"
                        : "bg-red-500 text-white"
                      : "bg-white text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <input type="hidden" {...register("type")} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="date" className="text-sm text-slate-600">Date</Label>
              <Input id="date" type="date" {...register("date")} className="mt-1" />
              {errors.date && <p className="text-xs text-red-500 mt-1">Required</p>}
            </div>
            <div>
              <Label htmlFor="amount" className="text-sm text-slate-600">Amount (₹)</Label>
              <Input id="amount" type="number" step="0.01" placeholder="0.00" {...register("amount")} className="mt-1" />
              {errors.amount && <p className="text-xs text-red-500 mt-1">Enter valid amount</p>}
            </div>
          </div>

          <div>
            <Label className="text-sm text-slate-600">Category</Label>
            <Select onValueChange={(v) => setValue("category", v)} defaultValue={editTransaction?.category}>
              <SelectTrigger className="mt-1">
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {errors.category && <p className="text-xs text-red-500 mt-1">Required</p>}
          </div>

          <div>
            <Label className="text-sm text-slate-600">Payment Mode</Label>
            <Select
              onValueChange={(v) => setValue("paymentMode", v as "cash" | "upi" | "bank" | "card")}
              defaultValue={editTransaction?.paymentMode ?? "upi"}
            >
              <SelectTrigger className="mt-1">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PAYMENT_MODES.map((m) => (
                  <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="description" className="text-sm text-slate-600">Description / Note</Label>
            <Input id="description" placeholder="e.g. Grocery shopping at D-Mart" {...register("description")} className="mt-1" />
            {errors.description && <p className="text-xs text-red-500 mt-1">Required</p>}
          </div>

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
            <Button
              type="submit"
              disabled={isSubmitting}
              className={`flex-1 text-white ${txType === "income" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-red-500 hover:bg-red-600"}`}
            >
              {isSubmitting ? "Saving..." : editTransaction ? "Update" : "Add Transaction"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
