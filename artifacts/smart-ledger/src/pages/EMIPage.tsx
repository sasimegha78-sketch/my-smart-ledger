import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { getEMIs, addEMI, updateEMI, deleteEMI } from "@/lib/firestore";
import type { EMI } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { motion } from "framer-motion";
import { Plus, Edit2, Trash2, CreditCard, RefreshCw } from "lucide-react";

const EMI_CATEGORIES = ["Home Loan", "Car Loan", "Personal Loan", "Education Loan", "Netflix", "Spotify", "Amazon Prime", "Gym", "Insurance", "Other"];

export default function EMIPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<EMI[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EMI | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", type: "emi" as EMI["type"], amount: "", dueDate: "1", totalInstallments: "", paidInstallments: "", category: "", note: "" });

  useEffect(() => {
    if (!user) return;
    getEMIs(user.uid).then((data) => { setItems(data); setLoading(false); });
  }, [user]);

  const summary = useMemo(() => {
    const active = items.filter((i) => i.isActive);
    const monthlyEMI = active.filter((i) => i.type === "emi").reduce((s, i) => s + i.amount, 0);
    const monthlySub = active.filter((i) => i.type === "subscription").reduce((s, i) => s + i.amount, 0);
    return { monthlyEMI, monthlySub, total: monthlyEMI + monthlySub, count: active.length };
  }, [items]);

  const today = new Date().getDate();
  const upcoming = items.filter((i) => i.isActive && i.dueDate >= today && i.dueDate <= today + 7);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: "", type: "subscription", amount: "", dueDate: "1", totalInstallments: "", paidInstallments: "0", category: "", note: "" });
    setModalOpen(true);
  };

  const openEdit = (item: EMI) => {
    setEditing(item);
    setForm({ name: item.name, type: item.type, amount: String(item.amount), dueDate: String(item.dueDate), totalInstallments: String(item.totalInstallments ?? ""), paidInstallments: String(item.paidInstallments ?? 0), category: item.category, note: item.note ?? "" });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!user || !form.name || !form.amount || !form.category) return toast({ title: "Fill required fields", variant: "destructive" });
    const data: Omit<EMI, "id"> = {
      name: form.name, type: form.type, amount: Number(form.amount),
      dueDate: Number(form.dueDate), category: form.category, isActive: true,
      note: form.note || undefined, createdAt: editing?.createdAt ?? new Date().toISOString(),
      ...(form.type === "emi" ? { totalInstallments: form.totalInstallments ? Number(form.totalInstallments) : undefined, paidInstallments: Number(form.paidInstallments) } : {}),
    };
    if (editing) {
      await updateEMI(user.uid, editing.id, data);
      setItems((prev) => prev.map((i) => i.id === editing.id ? { ...i, ...data } : i));
      toast({ title: "Updated" });
    } else {
      const item = await addEMI(user.uid, data);
      setItems((prev) => [...prev, item]);
      toast({ title: "Added" });
    }
    setModalOpen(false);
  };

  const handleDelete = async () => {
    if (!user || !deleteId) return;
    await deleteEMI(user.uid, deleteId);
    setItems((prev) => prev.filter((i) => i.id !== deleteId));
    setDeleteId(null);
    toast({ title: "Deleted" });
  };

  const toggleActive = async (item: EMI) => {
    if (!user) return;
    await updateEMI(user.uid, item.id, { isActive: !item.isActive });
    setItems((prev) => prev.map((i) => i.id === item.id ? { ...i, isActive: !i.isActive } : i));
  };

  if (loading) return <div className="p-6 space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-20 bg-muted rounded-2xl animate-pulse" />)}</div>;

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-xl"><CreditCard className="w-5 h-5 text-purple-600 dark:text-purple-400" /></div>
          <div><h1 className="text-xl font-bold text-foreground">EMI & Subscriptions</h1><p className="text-sm text-muted-foreground">Track recurring obligations</p></div>
        </div>
        <Button onClick={openAdd} className="bg-emerald-600 hover:bg-emerald-700 text-white" size="sm"><Plus className="w-4 h-4 mr-1" />Add</Button>
      </motion.div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {[
          { label: "Monthly EMIs", value: formatCurrency(summary.monthlyEMI), color: "text-red-500" },
          { label: "Subscriptions", value: formatCurrency(summary.monthlySub), color: "text-blue-600 dark:text-blue-400" },
          { label: "Total Monthly", value: formatCurrency(summary.total), color: "text-foreground" },
          { label: "Active Items", value: String(summary.count), color: "text-emerald-600 dark:text-emerald-400" },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-card border border-border rounded-2xl p-3 lg:p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-base font-bold mt-0.5 ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800 rounded-2xl p-4 mb-4">
          <h3 className="font-semibold text-amber-700 dark:text-amber-400 text-sm mb-2">⏰ Due in next 7 days</h3>
          <div className="space-y-1.5">
            {upcoming.map((i) => (
              <div key={i.id} className="flex justify-between text-sm">
                <span className="text-foreground">{i.name}</span>
                <span className="font-medium text-amber-600 dark:text-amber-400">{formatCurrency(i.amount)} on {i.dueDate}th</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Lists by type */}
      {(["emi", "subscription"] as const).map((type) => {
        const list = items.filter((i) => i.type === type);
        if (list.length === 0) return null;
        return (
          <div key={type} className="mb-4 bg-card border border-border rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border">
              <h2 className="font-semibold text-foreground text-sm flex items-center gap-2">
                {type === "emi" ? <CreditCard className="w-4 h-4 text-red-500" /> : <RefreshCw className="w-4 h-4 text-blue-500" />}
                {type === "emi" ? "EMI Loans" : "Subscriptions"}
              </h2>
            </div>
            <div className="divide-y divide-border">
              {list.map((item) => (
                <div key={item.id} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/30 group transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={`text-sm font-medium ${item.isActive ? "text-foreground" : "text-muted-foreground line-through"}`}>{item.name}</p>
                      {!item.isActive && <span className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded">Paused</span>}
                    </div>
                    <p className="text-xs text-muted-foreground">{item.category} · Due: {item.dueDate}th of month{item.type === "emi" && item.totalInstallments ? ` · ${item.paidInstallments ?? 0}/${item.totalInstallments} paid` : ""}</p>
                  </div>
                  <p className={`text-sm font-semibold shrink-0 ${item.isActive ? "text-foreground" : "text-muted-foreground"}`}>{formatCurrency(item.amount)}/mo</p>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                    <button onClick={() => toggleActive(item)} className={`text-xs px-2 py-1 rounded-lg transition-colors ${item.isActive ? "bg-amber-50 dark:bg-amber-900/20 text-amber-600 hover:bg-amber-100" : "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 hover:bg-emerald-100"}`}>
                      {item.isActive ? "Pause" : "Resume"}
                    </button>
                    <button onClick={() => openEdit(item)} className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg text-muted-foreground hover:text-blue-500"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => setDeleteId(item.id)} className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-muted-foreground hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {items.length === 0 && (
        <div className="text-center py-16 bg-card border border-border rounded-2xl">
          <CreditCard className="w-10 h-10 text-muted mx-auto mb-2" />
          <p className="text-muted-foreground text-sm">No EMIs or subscriptions yet</p>
        </div>
      )}

      <Dialog open={modalOpen} onOpenChange={(o) => !o && setModalOpen(false)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>{editing ? "Edit" : "Add"} {form.type === "emi" ? "EMI" : "Subscription"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-sm text-muted-foreground">Type</Label>
              <div className="flex mt-1 rounded-xl overflow-hidden border border-border">
                {(["subscription","emi"] as const).map((t) => (
                  <button key={t} type="button" onClick={() => setForm((f) => ({ ...f, type: t }))}
                    className={`flex-1 py-2 text-sm font-medium transition-colors capitalize ${form.type === t ? "bg-emerald-500 text-white" : "bg-background text-muted-foreground hover:bg-muted"}`}>{t}</button>
                ))}
              </div>
            </div>
            <div><Label className="text-sm text-muted-foreground">Name *</Label><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1" placeholder="e.g. Netflix, SBI Home Loan" /></div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label className="text-sm text-muted-foreground">Amount (₹/mo) *</Label><Input type="number" value={form.amount} onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))} className="mt-1" /></div>
              <div><Label className="text-sm text-muted-foreground">Due Date (day)</Label><Input type="number" min="1" max="31" value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} className="mt-1" /></div>
            </div>
            {form.type === "emi" && (
              <div className="grid grid-cols-2 gap-2">
                <div><Label className="text-sm text-muted-foreground">Total EMIs</Label><Input type="number" value={form.totalInstallments} onChange={(e) => setForm((f) => ({ ...f, totalInstallments: e.target.value }))} className="mt-1" /></div>
                <div><Label className="text-sm text-muted-foreground">Paid So Far</Label><Input type="number" value={form.paidInstallments} onChange={(e) => setForm((f) => ({ ...f, paidInstallments: e.target.value }))} className="mt-1" /></div>
              </div>
            )}
            <div><Label className="text-sm text-muted-foreground">Category *</Label>
              <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{EMI_CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label className="text-sm text-muted-foreground">Note</Label><Input value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} className="mt-1" /></div>
            <div className="flex gap-2"><Button variant="outline" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button><Button onClick={handleSave} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white">Save</Button></div>
          </div>
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete?</AlertDialogTitle><AlertDialogDescription>This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
