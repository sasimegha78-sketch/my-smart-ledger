import { useState, useEffect, useMemo } from "react";
import { useAuth } from "@/context/AuthContext";
import { getNetWorthItems, addNetWorthItem, updateNetWorthItem, deleteNetWorthItem } from "@/lib/firestore";
import type { NetWorthItem } from "@/lib/types";
import { NET_WORTH_ASSET_CATEGORIES, NET_WORTH_LIABILITY_CATEGORIES } from "@/lib/types";
import { formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { motion } from "framer-motion";
import { Plus, Edit2, Trash2, TrendingUp, TrendingDown, Landmark } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from "recharts";

const COLORS = ["#10b981","#3b82f6","#f59e0b","#8b5cf6","#06b6d4","#f97316","#ec4899","#84cc16"];

export default function NetWorthPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [items, setItems] = useState<NetWorthItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<NetWorthItem | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState({ name: "", value: "", kind: "asset" as "asset" | "liability", category: "", note: "" });

  useEffect(() => {
    if (!user) return;
    getNetWorthItems(user.uid).then((data) => { setItems(data); setLoading(false); });
  }, [user]);

  const { totalAssets, totalLiabilities, netWorth, assetData, liabilityData } = useMemo(() => {
    const assets = items.filter((i) => i.kind === "asset");
    const liabilities = items.filter((i) => i.kind === "liability");
    const ta = assets.reduce((s, i) => s + i.value, 0);
    const tl = liabilities.reduce((s, i) => s + i.value, 0);
    const assetByCat: Record<string, number> = {};
    for (const a of assets) assetByCat[a.category] = (assetByCat[a.category] ?? 0) + a.value;
    const liabByCat: Record<string, number> = {};
    for (const l of liabilities) liabByCat[l.category] = (liabByCat[l.category] ?? 0) + l.value;
    return {
      totalAssets: ta, totalLiabilities: tl, netWorth: ta - tl,
      assetData: Object.entries(assetByCat).map(([name, value]) => ({ name, value })),
      liabilityData: Object.entries(liabByCat).map(([name, value]) => ({ name, value })),
    };
  }, [items]);

  const openAdd = (kind: "asset" | "liability") => {
    setEditing(null);
    setForm({ name: "", value: "", kind, category: "", note: "" });
    setModalOpen(true);
  };

  const openEdit = (item: NetWorthItem) => {
    setEditing(item);
    setForm({ name: item.name, value: String(item.value), kind: item.kind, category: item.category, note: item.note ?? "" });
    setModalOpen(true);
  };

  const handleSave = async () => {
    if (!user || !form.name || !form.value || !form.category) return toast({ title: "Fill all required fields", variant: "destructive" });
    const data = { name: form.name, value: Number(form.value), kind: form.kind, category: form.category, note: form.note, updatedAt: new Date().toISOString() };
    if (editing) {
      await updateNetWorthItem(user.uid, editing.id, data);
      setItems((prev) => prev.map((i) => i.id === editing.id ? { ...i, ...data } : i));
      toast({ title: "Updated" });
    } else {
      const item = await addNetWorthItem(user.uid, data);
      setItems((prev) => [...prev, item]);
      toast({ title: "Added" });
    }
    setModalOpen(false);
  };

  const handleDelete = async () => {
    if (!user || !deleteId) return;
    await deleteNetWorthItem(user.uid, deleteId);
    setItems((prev) => prev.filter((i) => i.id !== deleteId));
    setDeleteId(null);
    toast({ title: "Deleted" });
  };

  if (loading) return <div className="p-6 space-y-4">{[...Array(3)].map((_, i) => <div key={i} className="h-24 bg-muted rounded-2xl animate-pulse" />)}</div>;

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto">
      <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mb-6">
        <div className="flex items-center gap-2">
          <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl"><Landmark className="w-5 h-5 text-blue-600 dark:text-blue-400" /></div>
          <div><h1 className="text-xl font-bold text-foreground">Net Worth</h1><p className="text-sm text-muted-foreground">Assets & Liabilities</p></div>
        </div>
      </motion.div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3 mb-6">
        {[
          { label: "Total Assets", value: totalAssets, color: "text-emerald-600 dark:text-emerald-400", icon: TrendingUp },
          { label: "Total Liabilities", value: totalLiabilities, color: "text-red-500", icon: TrendingDown },
          { label: "Net Worth", value: netWorth, color: netWorth >= 0 ? "text-blue-600 dark:text-blue-400" : "text-red-600", icon: Landmark },
        ].map(({ label, value, color, icon: Icon }) => (
          <div key={label} className="bg-card border border-border rounded-2xl p-4">
            <Icon className={`w-4 h-4 ${color} mb-1`} />
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className={`text-lg font-bold ${color}`}>{formatCurrency(value)}</p>
          </div>
        ))}
      </div>

      {/* Charts */}
      {(assetData.length > 0 || liabilityData.length > 0) && (
        <div className="grid lg:grid-cols-2 gap-4 mb-6">
          {assetData.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-4">
              <h3 className="font-semibold text-sm text-foreground mb-3">Assets Breakdown</h3>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart><Pie data={assetData} cx="50%" cy="50%" outerRadius={65} dataKey="value" paddingAngle={2}>
                  {assetData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie><Tooltip formatter={(v: number) => formatCurrency(v)} /></PieChart>
              </ResponsiveContainer>
            </div>
          )}
          {liabilityData.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-4">
              <h3 className="font-semibold text-sm text-foreground mb-3">Liabilities Breakdown</h3>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart><Pie data={liabilityData} cx="50%" cy="50%" outerRadius={65} dataKey="value" paddingAngle={2}>
                  {liabilityData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie><Tooltip formatter={(v: number) => formatCurrency(v)} /></PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      )}

      {/* Assets & Liabilities lists */}
      {(["asset", "liability"] as const).map((kind) => (
        <div key={kind} className="mb-4 bg-card border border-border rounded-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <h2 className="font-semibold text-foreground text-sm capitalize">{kind === "asset" ? "Assets" : "Liabilities"}</h2>
            <Button size="sm" onClick={() => openAdd(kind)} className={kind === "asset" ? "bg-emerald-600 hover:bg-emerald-700 text-white h-7 text-xs" : "bg-red-500 hover:bg-red-600 text-white h-7 text-xs"}>
              <Plus className="w-3.5 h-3.5 mr-1" />Add
            </Button>
          </div>
          {items.filter((i) => i.kind === kind).length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-6">No {kind === "asset" ? "assets" : "liabilities"} added yet</p>
          ) : (
            <div className="divide-y divide-border">
              {items.filter((i) => i.kind === kind).map((item) => (
                <div key={item.id} className="flex items-center gap-3 px-4 py-3 group hover:bg-muted/30 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{item.name}</p>
                    <p className="text-xs text-muted-foreground">{item.category}{item.note ? ` · ${item.note}` : ""}</p>
                  </div>
                  <p className={`text-sm font-semibold ${kind === "asset" ? "text-emerald-600 dark:text-emerald-400" : "text-red-500"}`}>{formatCurrency(item.value)}</p>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(item)} className="p-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg text-muted-foreground hover:text-blue-500"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => setDeleteId(item.id)} className="p-1.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg text-muted-foreground hover:text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}

      <Dialog open={modalOpen} onOpenChange={(o) => !o && setModalOpen(false)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader><DialogTitle>{editing ? "Edit" : "Add"} {form.kind === "asset" ? "Asset" : "Liability"}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label className="text-sm text-muted-foreground">Name *</Label><Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="mt-1" placeholder="e.g. SBI Savings Account" /></div>
            <div><Label className="text-sm text-muted-foreground">Value (₹) *</Label><Input type="number" value={form.value} onChange={(e) => setForm((f) => ({ ...f, value: e.target.value }))} className="mt-1" /></div>
            <div><Label className="text-sm text-muted-foreground">Category *</Label>
              <Select value={form.category} onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                <SelectTrigger className="mt-1"><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>{(form.kind === "asset" ? NET_WORTH_ASSET_CATEGORIES : NET_WORTH_LIABILITY_CATEGORIES).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label className="text-sm text-muted-foreground">Note</Label><Input value={form.note} onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))} className="mt-1" placeholder="Optional" /></div>
            <div className="flex gap-2 pt-1"><Button variant="outline" onClick={() => setModalOpen(false)} className="flex-1">Cancel</Button><Button onClick={handleSave} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white">Save</Button></div>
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
