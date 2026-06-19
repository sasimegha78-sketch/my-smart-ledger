import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { getInvestments, addInvestment, updateInvestment, deleteInvestment } from "@/lib/firestore";
import type { Investment } from "@/lib/types";
import { INVESTMENT_TYPES } from "@/lib/types";
import { formatCurrency, formatDate } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { motion } from "framer-motion";
import { Plus, Edit2, Trash2, TrendingUp, TrendingDown, Minus } from "lucide-react";

export default function InvestmentsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<Investment[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Investment | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "", type: "fd" as Investment["type"], investedAmount: "",
    currentValue: "", startDate: "", maturityDate: "", interestRate: "", note: "",
  });

  useEffect(() => {
    if (!user) return;
    getInvestments(user.uid).then((data) => { setItems(data); setLoading(false); });
  }, [user]);

  const summary = useMemo(() => {
    const totalInvested = items.reduce((s, i) => s + i.investedAmount, 0);
    const totalCurrent = items.reduce((s, i) => s + i.currentValue, 0);
    const pnl = totalCurrent - totalInvested;
    const pnlPct = totalInvested > 0 ? (pnl / totalInvested) * 100 : 0;
    return { totalInvested, totalCurrent, pnl, pnlPct };
  }, [items]);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: "", type: "fd", investedAmount: "", currentValue: "", startDate: new Date().toISOString().split("T")[0], maturityDate: "", interestRate: "", note: "" });
    setModalOpen(true);
  };

  const openEdit = (item: Investment) => {
    setEditing(item);
    setForm({ name: item.name, type: item.type, investedAmount: String(item.investedAmount), currentValue: String(item.currentValue), startDate: item.startDate, maturityDate: item.maturityDate ?? "", interestRate: String(item.interestRate ?? ""), note: item.note ?? "" });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!user || !form.name || !form.investedAmount) return toast({ title: "Fill required fields", variant: "destructive" });
    const data = {
      name: form.name, type: form.type,
      investedAmount: Number(form.investedAmount), currentValue: Number(form.currentValue || form.investedAmount),
      startDate: form.startDate, maturityDate: form.maturityDate || undefined,
      interestRate: form.interestRate ? Number(form.interestRate) : undefined,
      note: form.note || undefined, createdAt: editing?.createdAt ?? new Date().toISOString(),
    };
    if (editing) {
      await updateInvestment(user.uid, editing.id, data);
      setItems((prev) => prev.map((i) => i.id === editing.id ? { ...i, ...data } : i));
      toast({ title: "Updated" });
    } else {
      const item = await addInvestment(user.uid, data);
      setItems((prev) => [...prev, item]);
      toast({ title: "Added" });
    }
    setModalOpen(false);
  };

  const handleDelete = async () => {
    if (!user || !deleteId) return;
    await deleteInvestment(user.uid, deleteId);
    setItems((prev) => prev.filter((i) => i.id !== deleteId));
    setDeleteId(null);
    toast({ title: "Deleted" });
  };

  if (loading) return <div className="p-6 space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-24 bg-muted rounded-2xl animate-pulse" />)}</div>;

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-emerald-100 dark:bg-emerald-900/30 rounded-xl"><TrendingUp className="w-5 h-5 text-emerald-600 dark:text-emerald-400" /></div>
          <div><h1 className="text-xl font-bold text-foreground">Investments</h1><p className="text-sm text-muted-foreground">FD, Stocks, Mutual Funds & more</p></div>
        </div>
        <Button onClick={openAdd} className="bg-emerald-600 hover:bg-emerald-700 text-white" size="sm"><Plus className="w-4 h-4 mr-1" />Add</Button>
      </motion.div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {[
          { label: "Total Invested", value: formatCurrency(summary.totalInvested), color: "text-foreground" },
          { label: "Current Value", value: formatCurrency(summary.totalCurrent), color: "text-blue-600 dark:text-blue-400" },
          { label: "P&L", value: formatCurrency(summary.pnl), color: summary.pnl >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500" },
          { label: "Returns", value: `${summary.pnlPct >= 0 ? "+" : ""}${summary.pnlPct.toFixed(1)}%`, color: summary.pnlPct >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500" },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-card border border-border rounded-2xl p-3 lg:p-4">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-base font-bold mt-0.5 ${color}`}>{value}</p>
          </div>
        ))}
      </div>

      {/* List */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden">
        <div className="hidden lg:grid grid-cols-[1fr_110px_120px_120px_100px_90px_60px] px-4 py-2.5 bg-muted/50 border-b border-border text-xs font-semibold text-muted-foreground uppercase tracking-wide gap-2">
          <span>Investment</span><span>Type</span><span className="text-right">Invested</span><span className="text-right">Current</span><span className="text-right">P&L</span><span>Maturity</span><span />
        </div>
        {items.length === 0 ? (
          <div className="py-14 text-center"><TrendingUp className="w-10 h-10 text-muted mx-auto mb-2" /><p className="text-muted-foreground text-sm">No investments yet</p></div>
        ) : (
          <div className="divide-y divide-border">
            {items.map((item) => {
              const pnl = item.currentValue - item.investedAmount;
              const pct = item.investedAmount > 0 ? (pnl / item.investedAmount) * 100 : 0;
              return (
                <div key={item.id} className="group">
                  <div className="hidden lg:grid grid-cols-[1fr_110px_120px_120px_100px_90px_60px] px-4 py-3 items-center gap-2 hover:bg-muted/30 transition-colors">
                    <div>
                      <p className="text-sm font-medium text-foreground">{item.name}</p>
                      {item.note && <p className="text-xs text-muted-foreground">{item.note}</p>}
                      {item.interestRate && <p className="text-xs text-muted-foreground">{item.interestRate}% p.a.</p>}
                    </div>
                    <span className="text-xs text-muted-foreground">{INVESTMENT_TYPES.find((t) => t.value === item.type)?.label ?? item.type}</span>
                    <span className="text-sm font-medium text-right text-foreground">{formatCurrency(item.investedAmount)}</span>
                    <span className="text-sm font-medium text-right text-blue-600 dark:text-blue-400">{formatCurrency(item.currentValue)}</span>
                    <div className="text-right">
                      <span className={`text-sm font-semibold ${pnl >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`}>{pnl >= 0 ? "+" : ""}{formatCurrency(pnl)}</span>
                      <p className={`text-xs ${pct >= 0 ? "text-emerald-500" : "text-red-400"}`}>{pct >= 0 ? "+" : ""}{pct.toFixed(1)}%</p>
                    </div>
                    <span className="text-xs text-muted-foreground">{item.maturityDate ? formatDate(item.maturityDate) : "—"}</span>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity justify-end">
                      <button onClick={() => openEdit(item)} className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg text-muted-foreground hover:text-blue-500"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => setDeleteId(item.id)} className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-muted-foreground hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                  {/* Mobile */}
                  <div className="lg:hidden flex items-center gap-3 px-4 py-3">
                    <div className={`p-2 rounded-xl ${pnl >= 0 ? "bg-emerald-50 dark:bg-emerald-900/20" : "bg-red-50 dark:bg-red-900/20"}`}>
                      {pnl >= 0 ? <TrendingUp className="w-4 h-4 text-emerald-600 dark:text-emerald-400" /> : pnl === 0 ? <Minus className="w-4 h-4 text-slate-400" /> : <TrendingDown className="w-4 h-4 text-red-500" />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-foreground">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{INVESTMENT_TYPES.find((t) => t.value === item.type)?.label} · Invested: {formatCurrency(item.investedAmount)}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-blue-600 dark:text-blue-400">{formatCurrency(item.currentValue)}</p>
                      <p className={`text-xs font-medium ${pnl >= 0 ? "text-emerald-500" : "text-red-400"}`}>{pct >= 0 ? "+" : ""}{pct.toFixed(1)}%</p>
                    </div>
                    <div className="flex flex-col gap-1">
                      <button onClick={() => openEdit(item)} className="p-1 text-muted-foreground hover:text-blue-500"><Edit2 className="w-3.5 h-3.5" /></button>
                      <button onClick={() => setDeleteId(item.id)} className="p-1 text-muted-foreground hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Dialog open={modalOpen} onOpenChange={(o) => !o && setModalOpen(false)}>
        <DialogContent className="sm:max-w-sm max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? "Edit" : "Add"} Investment</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-sm text-muted-foreground">Name *</Label><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1" placeholder="e.g. SBI FD 2024" /></div>
            <div><Label className="text-sm text-muted-foreground">Type</Label>
              <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v as Investment["type"] }))}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>{INVESTMENT_TYPES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label className="text-sm text-muted-foreground">Invested (₹) *</Label><Input type="number" value={form.investedAmount} onChange={(e) => setForm((f) => ({ ...f, investedAmount: e.target.value }))} className="mt-1" /></div>
              <div><Label className="text-sm text-muted-foreground">Current Value (₹)</Label><Input type="number" value={form.currentValue} onChange={(e) => setForm((f) => ({ ...f, currentValue: e.target.value }))} className="mt-1" /></div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label className="text-sm text-muted-foreground">Start Date</Label><Input type="date" value={form.startDate} onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))} className="mt-1" /></div>
              <div><Label className="text-sm text-muted-foreground">Maturity Date</Label><Input type="date" value={form.maturityDate} onChange={(e) => setForm((f) => ({ ...f, maturityDate: e.target.value }))} className="mt-1" /></div>
            </div>
            <div><Label className="text-sm text-muted-foreground">Interest Rate (% p.a.)</Label><Input type="number" step="0.01" value={form.interestRate} onChange={(e) => setForm((f) => ({ ...f, interestRate: e.target.value }))} className="mt-1" placeholder="e.g. 7.5" /></div>
            <div><Label className="text-sm text-muted-foreground">Note</Label><Input value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} className="mt-1" /></div>
            <div className="flex gap-2"><Button variant="outline" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button><Button onClick={handleSave} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white">Save</Button></div>
          </div>
        </DialogContent>
      </Dialog>
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Delete Investment?</AlertDialogTitle><AlertDialogDescription>This cannot be undone.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={handleDelete} className="bg-red-500 hover:bg-red-600">Delete</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
