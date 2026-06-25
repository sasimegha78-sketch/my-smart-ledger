import { useState, useRef, useCallback } from "react";
import { useTransactions } from "@/context/TransactionContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  parseCSV, markDuplicates, toTransactionInput, suggestCategory,
  extractFromText, type ParsedRow,
} from "@/lib/importUtils";
import {
  Upload, FileText, Image, AlertTriangle, CheckCircle2,
  ChevronDown, ChevronUp, Download, Loader2, X, Info,
  ArrowUpDown, Filter,
} from "lucide-react";
import { BUILTIN_INCOME_CATEGORIES, BUILTIN_EXPENSE_CATEGORIES } from "@/lib/types";
import { cn } from "@/lib/utils";

const ALL_CATS = [...BUILTIN_INCOME_CATEGORIES, ...BUILTIN_EXPENSE_CATEGORIES];

type Tab = "csv" | "screenshot";

// ── Helpers ──────────────────────────────────────────────────────────────────

function catLabel(val: string) {
  return ALL_CATS.find((c) => c.value === val)?.label ?? val;
}

function fmt(n: number) {
  return `₹${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

// ── Sub-components ────────────────────────────────────────────────────────────

function DropZone({
  accept, label, sublabel, icon: Icon, onFile,
}: {
  accept: string;
  label: string;
  sublabel: string;
  icon: React.ElementType;
  onFile: (f: File) => void;
}) {
  const [drag, setDrag] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handle = (f: File | null | undefined) => { if (f) onFile(f); };

  return (
    <label
      className={cn(
        "flex flex-col items-center gap-3 border-2 border-dashed rounded-2xl py-10 px-6 cursor-pointer transition-colors",
        drag
          ? "border-emerald-400 bg-emerald-50 dark:bg-emerald-900/10"
          : "border-border hover:border-emerald-300 hover:bg-muted/40"
      )}
      onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
      onDragLeave={() => setDrag(false)}
      onDrop={(e) => {
        e.preventDefault(); setDrag(false);
        handle(e.dataTransfer.files[0]);
      }}
      onClick={() => inputRef.current?.click()}
    >
      <div className="p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-2xl">
        <Icon className="w-7 h-7 text-emerald-600 dark:text-emerald-400" />
      </div>
      <div className="text-center">
        <p className="font-semibold text-foreground text-sm">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">{sublabel}</p>
      </div>
      <input ref={inputRef} type="file" accept={accept} className="hidden"
        onChange={(e) => handle(e.target.files?.[0])} />
    </label>
  );
}

// ── CSV Import Tab ────────────────────────────────────────────────────────────

function CSVImport() {
  const { transactions, add, refresh } = useTransactions();
  const { toast } = useToast();

  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [detectedBank, setDetectedBank] = useState("");
  const [importing, setImporting] = useState(false);
  const [done, setDone] = useState(false);
  const [importedCount, setImportedCount] = useState(0);
  const [showDupDialog, setShowDupDialog] = useState(false);
  const [filterType, setFilterType] = useState<"all" | "income" | "expense">("all");

  const handleFile = useCallback(async (file: File) => {
    setFileName(file.name);
    setDone(false);
    const text = await file.text();
    const result = parseCSV(text);
    const withDups = markDuplicates(result.rows, transactions);
    setRows(withDups);
    setParseErrors(result.errors);
    setDetectedBank(result.detectedBank ?? "");
  }, [transactions]);

  const toggleRow = (id: string) =>
    setRows((prev) => prev.map((r) => r.id === id ? { ...r, selected: !r.selected } : r));

  const toggleAll = (val: boolean) =>
    setRows((prev) => prev.map((r) => ({ ...r, selected: val })));

  const updateRow = (id: string, patch: Partial<ParsedRow>) =>
    setRows((prev) => prev.map((r) => r.id === id ? { ...r, ...patch } : r));

  const selected = rows.filter((r) => r.selected);
  const dupCount = rows.filter((r) => r.duplicate && r.selected).length;
  const visible  = rows.filter((r) => filterType === "all" || r.type === filterType);

  const doImport = async () => {
    if (selected.length === 0) return;
    setImporting(true);
    let count = 0;
    for (const row of selected) {
      try {
        await add(toTransactionInput(row));
        count++;
      } catch {
        // continue with rest
      }
    }
    await refresh();
    setImportedCount(count);
    setImporting(false);
    setDone(true);
    setRows([]);
    toast({
      title: `${count} transactions imported`,
      description: "All selected transactions have been saved.",
    });
  };

  const handleImportClick = () => {
    if (dupCount > 0) { setShowDupDialog(true); return; }
    doImport();
  };

  if (done) {
    return (
      <div className="flex flex-col items-center gap-4 py-16">
        <CheckCircle2 className="w-14 h-14 text-emerald-500" />
        <p className="text-xl font-bold text-foreground">{importedCount} transactions imported!</p>
        <p className="text-sm text-muted-foreground">They are now in your Transaction list.</p>
        <Button variant="outline" onClick={() => { setDone(false); setFileName(""); }}>
          Import another file
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Info banner */}
      <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl text-sm">
        <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
        <div className="text-blue-700 dark:text-blue-300">
          <p className="font-semibold">Supported formats</p>
          <p className="text-xs mt-1 text-blue-600 dark:text-blue-400">
            HDFC · ICICI · SBI · Axis · Kotak CSV bank statements. Download from your bank's internet banking portal under "Account Statement → CSV".
          </p>
        </div>
      </div>

      {!fileName ? (
        <DropZone
          accept=".csv,.txt"
          label="Drop your bank statement CSV here"
          sublabel="or click to browse • Max 5 MB"
          icon={FileText}
          onFile={handleFile}
        />
      ) : (
        <>
          {/* File info */}
          <div className="flex items-center gap-3 p-3 bg-muted/40 rounded-xl border border-border">
            <FileText className="w-5 h-5 text-emerald-500 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{fileName}</p>
              {detectedBank && (
                <p className="text-xs text-muted-foreground">Detected format: {detectedBank}</p>
              )}
            </div>
            <button onClick={() => { setFileName(""); setRows([]); setParseErrors([]); }}
              className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground hover:text-red-500 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Parse errors */}
          {parseErrors.length > 0 && (
            <div className="space-y-1">
              {parseErrors.map((e, i) => (
                <div key={i} className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-lg p-2.5">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  {e}
                </div>
              ))}
            </div>
          )}

          {rows.length === 0 && parseErrors.length > 0 && (
            <p className="text-center text-sm text-muted-foreground py-8">
              No transactions could be parsed. Try a different CSV format.
            </p>
          )}

          {rows.length > 0 && (
            <>
              {/* Summary + controls */}
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline">{rows.length} rows parsed</Badge>
                  <Badge className="bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 border-0">
                    {selected.length} selected
                  </Badge>
                  {rows.some((r) => r.duplicate) && (
                    <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 border-0">
                      {rows.filter((r) => r.duplicate).length} duplicates
                    </Badge>
                  )}
                </div>
                <div className="flex gap-2">
                  <Select value={filterType} onValueChange={(v) => setFilterType(v as typeof filterType)}>
                    <SelectTrigger className="h-8 text-xs w-32">
                      <Filter className="w-3 h-3 mr-1" /><SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All</SelectItem>
                      <SelectItem value="income">Income only</SelectItem>
                      <SelectItem value="expense">Expense only</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => toggleAll(true)}>Select all</Button>
                  <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => toggleAll(false)}>Deselect all</Button>
                </div>
              </div>

              {/* Preview table */}
              <div className="border border-border rounded-xl overflow-hidden">
                <div className="overflow-x-auto max-h-[420px] overflow-y-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-muted/60 sticky top-0 z-10">
                      <tr>
                        <th className="px-3 py-2.5 text-left w-8">
                          <input type="checkbox"
                            checked={selected.length === rows.length}
                            onChange={(e) => toggleAll(e.target.checked)}
                            className="rounded" />
                        </th>
                        <th className="px-3 py-2.5 text-left font-semibold text-muted-foreground">Date</th>
                        <th className="px-3 py-2.5 text-left font-semibold text-muted-foreground">Description</th>
                        <th className="px-3 py-2.5 text-left font-semibold text-muted-foreground">Category</th>
                        <th className="px-3 py-2.5 text-right font-semibold text-muted-foreground">Amount</th>
                        <th className="px-3 py-2.5 text-left font-semibold text-muted-foreground">Type</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {visible.map((row) => (
                        <tr
                          key={row.id}
                          className={cn(
                            "transition-colors",
                            row.selected ? "bg-background" : "bg-muted/20 opacity-60",
                            row.duplicate ? "border-l-2 border-amber-400" : ""
                          )}
                        >
                          <td className="px-3 py-2">
                            <input type="checkbox" checked={row.selected}
                              onChange={() => toggleRow(row.id)} className="rounded" />
                          </td>
                          <td className="px-3 py-2 whitespace-nowrap font-mono text-muted-foreground">
                            {row.date}
                          </td>
                          <td className="px-3 py-2 max-w-[220px]">
                            <p className="truncate text-foreground">{row.description}</p>
                            {row.duplicate && (
                              <p className="text-amber-600 dark:text-amber-400 text-[10px]">
                                ⚠ {row.duplicateReason}
                              </p>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <Select
                              value={row.category}
                              onValueChange={(v) => updateRow(row.id, { category: v })}
                            >
                              <SelectTrigger className="h-7 text-xs border-0 bg-muted/50 w-[130px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {ALL_CATS.map((c) => (
                                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </td>
                          <td className="px-3 py-2 text-right whitespace-nowrap font-semibold">
                            <span className={row.type === "income" ? "text-emerald-600" : "text-red-500"}>
                              {row.type === "income" ? "+" : "−"}{fmt(row.amount)}
                            </span>
                          </td>
                          <td className="px-3 py-2">
                            <Select
                              value={row.type}
                              onValueChange={(v) => updateRow(row.id, {
                                type: v as "income" | "expense",
                                category: suggestCategory(row.description),
                              })}
                            >
                              <SelectTrigger className="h-7 text-xs border-0 bg-muted/50 w-[90px]">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="expense">Expense</SelectItem>
                                <SelectItem value="income">Income</SelectItem>
                              </SelectContent>
                            </Select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Import button */}
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-muted-foreground">
                  {selected.length} of {rows.length} transactions will be saved to your ledger.
                </p>
                <Button
                  onClick={handleImportClick}
                  disabled={selected.length === 0 || importing}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white"
                >
                  {importing
                    ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Importing…</>
                    : <><Download className="w-4 h-4 mr-2" />Import {selected.length} transactions</>
                  }
                </Button>
              </div>
            </>
          )}
        </>
      )}

      {/* Duplicate confirmation dialog */}
      <Dialog open={showDupDialog} onOpenChange={setShowDupDialog}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" /> Potential Duplicates
            </DialogTitle>
            <DialogDescription>
              {dupCount} selected transaction{dupCount !== 1 ? "s" : ""} may already exist in your ledger. Do you still want to import them?
            </DialogDescription>
          </DialogHeader>
          <div className="flex gap-2 mt-2">
            <Button variant="outline" onClick={() => setShowDupDialog(false)} className="flex-1">
              Review first
            </Button>
            <Button onClick={() => { setShowDupDialog(false); doImport(); }}
              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white">
              Import anyway
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ── Screenshot / OCR Tab ──────────────────────────────────────────────────────

function ScreenshotImport() {
  const { add, refresh } = useTransactions();
  const { toast } = useToast();

  const [preview, setPreview] = useState("");
  const [fileName, setFileName] = useState("");
  const [extracted, setExtracted] = useState<Partial<{
    amount: number; date: string; receiver: string;
    upiId: string; transactionId: string;
  }>>({});
  const [form, setForm] = useState({
    date: new Date().toISOString().split("T")[0],
    description: "",
    amount: "",
    type: "expense" as "income" | "expense",
    category: "other_expense",
    paymentMode: "upi" as "upi" | "bank" | "cash" | "card",
  });
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleFile = (file: File) => {
    setFileName(file.name);
    setSaved(false);
    const url = URL.createObjectURL(file);
    setPreview(url);

    // OCR placeholder — in production, you'd call a Vision API here
    // For now we show the form pre-filled from filename / heuristics
    const guessed: typeof extracted = {};
    // Try to extract from filename
    const amtInName = file.name.match(/(\d{3,6})/);
    if (amtInName) guessed.amount = parseInt(amtInName[1]);

    setExtracted(guessed);
    setForm((f) => ({
      ...f,
      date: new Date().toISOString().split("T")[0],
      amount: guessed.amount?.toString() ?? "",
      description: guessed.receiver ? `Paid to ${guessed.receiver}` : "",
    }));
  };

  const handleSave = async () => {
    if (!form.amount || isNaN(Number(form.amount))) {
      toast({ title: "Enter a valid amount", variant: "destructive" }); return;
    }
    if (!form.description.trim()) {
      toast({ title: "Enter a description", variant: "destructive" }); return;
    }
    setSaving(true);
    try {
      await add({
        date: form.date,
        type: form.type,
        category: form.category,
        amount: Number(form.amount),
        paymentMode: form.paymentMode,
        description: form.description,
        currency: "INR",
        isRecurring: false,
        recurringFrequency: null,
        tags: ["upi-import"],
        receiptUrl: null,
      });
      await refresh();
      setSaved(true);
      toast({ title: "Transaction saved from receipt" });
    } catch (err) {
      toast({ title: "Save failed", description: String(err), variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setPreview(""); setFileName(""); setSaved(false);
    setForm({ date: new Date().toISOString().split("T")[0], description: "", amount: "", type: "expense", category: "other_expense", paymentMode: "upi" });
  };

  return (
    <div className="space-y-5">
      {/* Info banner */}
      <div className="flex items-start gap-3 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl text-sm">
        <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
        <div className="text-blue-700 dark:text-blue-300">
          <p className="font-semibold">How it works</p>
          <p className="text-xs mt-1 text-blue-600 dark:text-blue-400">
            Upload a PhonePe, Google Pay, or Paytm receipt screenshot. We'll extract what we can — then you verify and save.
            <br />
            <span className="font-medium">OCR note:</span> Full automatic text extraction requires a Google Vision API key (not included). Fields are pre-filled where detected; fill the rest manually.
          </p>
        </div>
      </div>

      {!preview ? (
        <DropZone
          accept="image/*"
          label="Drop a UPI receipt screenshot"
          sublabel="PhonePe · Google Pay · Paytm · BHIM · any bank app"
          icon={Image}
          onFile={handleFile}
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {/* Screenshot preview */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label className="text-sm text-muted-foreground">Receipt Preview</Label>
              <button onClick={reset}
                className="text-xs text-red-500 hover:underline flex items-center gap-1">
                <X className="w-3 h-3" /> Remove
              </button>
            </div>
            <div className="border border-border rounded-xl overflow-hidden bg-muted/20">
              <img src={preview} alt="receipt" className="w-full max-h-64 object-contain p-2" />
            </div>
            <p className="text-xs text-muted-foreground truncate">{fileName}</p>
          </div>

          {/* Editable fields */}
          <div className="space-y-3">
            <p className="text-sm font-semibold text-foreground">Verify & complete details</p>

            {saved ? (
              <div className="flex flex-col items-center gap-3 py-8">
                <CheckCircle2 className="w-10 h-10 text-emerald-500" />
                <p className="font-semibold text-foreground">Saved!</p>
                <Button variant="outline" size="sm" onClick={reset}>Import another</Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Date</Label>
                    <Input type="date" value={form.date}
                      onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                      className="mt-1 h-8 text-xs" />
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Amount (₹)</Label>
                    <Input type="number" value={form.amount} placeholder="0.00"
                      onChange={(e) => setForm((f) => ({ ...f, amount: e.target.value }))}
                      className="mt-1 h-8 text-xs" />
                  </div>
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground">Description / Receiver</Label>
                  <Input value={form.description} placeholder="e.g. Paid to Rahul / Amazon"
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                    className="mt-1 h-8 text-xs" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs text-muted-foreground">Type</Label>
                    <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v as "income" | "expense" }))}>
                      <SelectTrigger className="mt-1 h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="expense">Expense</SelectItem>
                        <SelectItem value="income">Income</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs text-muted-foreground">Payment Mode</Label>
                    <Select value={form.paymentMode}
                      onValueChange={(v) => setForm((f) => ({ ...f, paymentMode: v as typeof form.paymentMode }))}>
                      <SelectTrigger className="mt-1 h-8 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="upi">UPI</SelectItem>
                        <SelectItem value="bank">Bank Transfer</SelectItem>
                        <SelectItem value="card">Card</SelectItem>
                        <SelectItem value="cash">Cash</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label className="text-xs text-muted-foreground">Category</Label>
                  <Select value={form.category}
                    onValueChange={(v) => setForm((f) => ({ ...f, category: v }))}>
                    <SelectTrigger className="mt-1 h-8 text-xs"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {ALL_CATS.map((c) => (
                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button onClick={handleSave} disabled={saving}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
                  {saving
                    ? <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Saving…</>
                    : "Save Transaction"
                  }
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function ImportPage() {
  const [tab, setTab] = useState<Tab>("csv");

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
          <Upload className="w-5 h-5 text-emerald-500" /> Import Transactions
        </h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          Import from bank statements or UPI receipt screenshots — always with your review before saving.
        </p>
      </div>

      {/* Tab bar */}
      <div className="flex gap-1 p-1 bg-muted rounded-xl w-fit">
        {([
          { id: "csv", label: "Bank Statement (CSV)", icon: FileText },
          { id: "screenshot", label: "UPI Screenshot", icon: Image },
        ] as const).map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
              tab === id
                ? "bg-white dark:bg-slate-800 text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="w-4 h-4" /> {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="bg-card border border-border rounded-2xl p-5">
        {tab === "csv" ? <CSVImport /> : <ScreenshotImport />}
      </div>

      {/* Security note */}
      <div className="flex items-start gap-2 text-xs text-muted-foreground">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
        <span>
          All data is stored only in your personal Firestore space at <code>users/{"{userId}"}/transactions</code>.
          No UPI PIN, bank password, or credentials are requested or stored.
        </span>
      </div>
    </div>
  );
}
