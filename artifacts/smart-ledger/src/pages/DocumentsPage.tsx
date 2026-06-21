import { useState, useEffect, useRef } from "react";
import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from "firebase/storage";
import { collection, addDoc, getDocs, deleteDoc, doc, query, orderBy } from "firebase/firestore";
import { storage, db } from "@/lib/firebase";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import type { VaultDocument, VaultDocumentCategory, VaultDocumentFileType } from "@/lib/types";
import { VAULT_CATEGORIES } from "@/lib/types";
import {
  FileText, Image, File, Upload, Trash2, Download,
  Search, FolderOpen, Plus, X, Shield,
} from "lucide-react";

const FILE_TYPE_MAP: Record<string, VaultDocumentFileType> = {
  "application/pdf": "PDF",
  "image/jpeg": "Image",
  "image/png": "Image",
  "image/gif": "Image",
  "image/webp": "Image",
};

const CATEGORY_COLORS: Record<VaultDocumentCategory, string> = {
  Aadhaar: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  PAN: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400",
  Education: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  Bank: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400",
  Bills: "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
  Receipts: "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400",
  Other: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400",
};

function FileIcon({ type }: { type: VaultDocumentFileType }) {
  if (type === "PDF") return <FileText className="w-5 h-5 text-red-500" />;
  if (type === "Image") return <Image className="w-5 h-5 text-blue-500" />;
  return <File className="w-5 h-5 text-slate-400" />;
}

function formatBytes(bytes: number) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(1) + " MB";
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export default function DocumentsPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [docs, setDocs] = useState<VaultDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState<string>("all");
  const [uploadOpen, setUploadOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<VaultDocument | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Upload form state
  const [docName, setDocName] = useState("");
  const [docCategory, setDocCategory] = useState<VaultDocumentCategory>("Other");
  const [docNotes, setDocNotes] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);

  const colRef = () => collection(db, "users", user!.uid, "documents");

  const loadDocs = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const q = query(colRef(), orderBy("uploadedAt", "desc"));
      const snap = await getDocs(q);
      setDocs(snap.docs.map((d) => ({ id: d.id, ...d.data() } as VaultDocument)));
    } catch {
      toast({ title: "Failed to load documents", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadDocs(); }, [user]);

  const resetForm = () => {
    setDocName("");
    setDocCategory("Other");
    setDocNotes("");
    setSelectedFile(null);
    setUploadProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSelectedFile(file);
    if (!docName) setDocName(file.name.replace(/\.[^.]+$/, ""));
  };

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !selectedFile) return;
    if (!docName.trim()) { toast({ title: "Document name is required", variant: "destructive" }); return; }

    setUploading(true);
    setUploadProgress(0);
    try {
      const docId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const storagePath = `users/${user.uid}/documents/${docId}/${selectedFile.name}`;
      const fileRef = ref(storage, storagePath);

      await new Promise<void>((resolve, reject) => {
        const task = uploadBytesResumable(fileRef, selectedFile);
        task.on(
          "state_changed",
          (snap) => setUploadProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
          reject,
          () => resolve()
        );
      });

      const fileUrl = await getDownloadURL(fileRef);
      const mimeType = selectedFile.type || "application/octet-stream";
      const fileType: VaultDocumentFileType = FILE_TYPE_MAP[mimeType] ?? "Other";
      const now = new Date().toISOString();

      const metadata = {
        name: docName.trim(),
        category: docCategory,
        type: fileType,
        fileUrl,
        storagePath,
        fileName: selectedFile.name,
        fileSize: selectedFile.size,
        mimeType,
        notes: docNotes.trim(),
        uploadedAt: now,
        updatedAt: now,
        userId: user.uid,
      };

      await addDoc(colRef(), metadata);
      toast({ title: "Document uploaded", description: docName.trim() });
      setUploadOpen(false);
      resetForm();
      loadDocs();
    } catch (err) {
      toast({ title: "Upload failed", description: String(err), variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !user) return;
    setDeleting(true);
    try {
      // Delete from Storage
      try {
        const fileRef = ref(storage, deleteTarget.storagePath);
        await deleteObject(fileRef);
      } catch {
        // File may already be deleted — continue removing Firestore metadata
      }
      // Delete Firestore record
      await deleteDoc(doc(db, "users", user.uid, "documents", deleteTarget.id));
      toast({ title: "Document deleted" });
      setDeleteTarget(null);
      loadDocs();
    } catch (err) {
      toast({ title: "Delete failed", description: String(err), variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  const filtered = docs.filter((d) => {
    const matchSearch = d.name.toLowerCase().includes(search.toLowerCase()) ||
      d.notes?.toLowerCase().includes(search.toLowerCase());
    const matchCat = filterCat === "all" || d.category === filterCat;
    return matchSearch && matchCat;
  });

  return (
    <div className="p-4 lg:p-6 max-w-4xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-500" /> Document Vault
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Securely store your important documents
          </p>
        </div>
        <Button onClick={() => setUploadOpen(true)} className="bg-emerald-600 hover:bg-emerald-700 text-white">
          <Plus className="w-4 h-4 mr-1" /> Upload Document
        </Button>
      </div>

      {/* Search + Filter */}
      <div className="flex gap-2 flex-wrap">
        <div className="relative flex-1 min-w-[180px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search documents..."
            className="pl-9"
          />
        </div>
        <Select value={filterCat} onValueChange={setFilterCat}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All categories</SelectItem>
            {VAULT_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Stats row */}
      <div className="flex gap-2 flex-wrap">
        {(["all", ...VAULT_CATEGORIES] as const).map((cat) => {
          const count = cat === "all" ? docs.length : docs.filter((d) => d.category === cat).length;
          if (cat !== "all" && count === 0) return null;
          return (
            <button
              key={cat}
              onClick={() => setFilterCat(cat)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                filterCat === cat
                  ? "bg-emerald-600 text-white"
                  : "bg-muted text-muted-foreground hover:bg-muted/80"
              }`}
            >
              {cat === "all" ? "All" : cat} {count > 0 && `(${count})`}
            </button>
          );
        })}
      </div>

      {/* Document list */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-7 h-7 border-[3px] border-emerald-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
          <FolderOpen className="w-12 h-12 text-muted-foreground/40" />
          <p className="font-medium text-muted-foreground">
            {docs.length === 0 ? "No documents yet" : "No documents match your search"}
          </p>
          <p className="text-sm text-muted-foreground/60">
            {docs.length === 0 ? "Upload your first document to get started" : "Try a different search or filter"}
          </p>
          {docs.length === 0 && (
            <Button onClick={() => setUploadOpen(true)} variant="outline" size="sm">
              <Upload className="w-4 h-4 mr-1" /> Upload Document
            </Button>
          )}
        </div>
      ) : (
        <div className="grid gap-3">
          {filtered.map((doc) => (
            <div
              key={doc.id}
              className="bg-card border border-border rounded-xl p-4 flex items-start gap-3 group hover:shadow-sm transition-shadow"
            >
              <div className="p-2 bg-muted rounded-lg shrink-0">
                <FileIcon type={doc.type} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-foreground text-sm truncate">{doc.name}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${CATEGORY_COLORS[doc.category]}`}>
                    {doc.category}
                  </span>
                  <Badge variant="outline" className="text-xs">{doc.type}</Badge>
                </div>
                {doc.notes && (
                  <p className="text-xs text-muted-foreground mt-1 truncate">{doc.notes}</p>
                )}
                <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                  <span>{doc.fileName}</span>
                  <span>·</span>
                  <span>{formatBytes(doc.fileSize)}</span>
                  <span>·</span>
                  <span>{formatDate(doc.uploadedAt)}</span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <a
                  href={doc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  download={doc.fileName}
                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-emerald-600 transition-colors"
                  title="Download"
                >
                  <Download className="w-4 h-4" />
                </a>
                <button
                  onClick={() => setDeleteTarget(doc)}
                  className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-red-500 transition-colors"
                  title="Delete"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Dialog */}
      <Dialog open={uploadOpen} onOpenChange={(o) => { setUploadOpen(o); if (!o) resetForm(); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="w-4 h-4 text-emerald-500" /> Upload Document
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleUpload} className="space-y-4">
            {/* File picker */}
            <div>
              <Label className="text-sm text-muted-foreground">File *</Label>
              <label className="mt-1 flex flex-col items-center gap-2 px-4 py-5 border-2 border-dashed border-border rounded-xl cursor-pointer hover:bg-muted/50 transition-colors">
                {selectedFile ? (
                  <div className="flex items-center gap-2 text-sm text-foreground font-medium">
                    <FileText className="w-4 h-4 text-emerald-500" />
                    {selectedFile.name}
                    <button type="button" onClick={(e) => { e.preventDefault(); setSelectedFile(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                      className="ml-1 text-red-400 hover:text-red-600">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <Upload className="w-6 h-6 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Click to select a file</span>
                    <span className="text-xs text-muted-foreground/60">PDF, Image, or any document</span>
                  </>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="*/*"
                  className="hidden"
                  onChange={handleFileSelect}
                />
              </label>
              {selectedFile && (
                <p className="text-xs text-muted-foreground mt-1">{formatBytes(selectedFile.size)}</p>
              )}
            </div>

            <div>
              <Label className="text-sm text-muted-foreground">Document Name *</Label>
              <Input
                value={docName}
                onChange={(e) => setDocName(e.target.value)}
                placeholder="e.g. Aadhaar Card"
                className="mt-1"
                required
              />
            </div>

            <div>
              <Label className="text-sm text-muted-foreground">Category</Label>
              <Select value={docCategory} onValueChange={(v) => setDocCategory(v as VaultDocumentCategory)}>
                <SelectTrigger className="mt-1"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {VAULT_CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm text-muted-foreground">Notes (optional)</Label>
              <Input
                value={docNotes}
                onChange={(e) => setDocNotes(e.target.value)}
                placeholder="e.g. Updated 2024, original scan"
                className="mt-1"
              />
            </div>

            {/* Progress bar */}
            {uploading && (
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Uploading…</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-muted rounded-full h-2">
                  <div
                    className="bg-emerald-500 h-2 rounded-full transition-all"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex gap-2 pt-1">
              <Button type="button" variant="outline" onClick={() => { setUploadOpen(false); resetForm(); }} className="flex-1" disabled={uploading}>
                Cancel
              </Button>
              <Button type="submit" disabled={uploading || !selectedFile} className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white">
                {uploading ? `Uploading ${uploadProgress}%…` : "Upload"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete confirm dialog */}
      <Dialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Document</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete <span className="font-semibold text-foreground">{deleteTarget?.name}</span>?
            This will permanently remove the file and its metadata.
          </p>
          <div className="flex gap-2 mt-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)} className="flex-1" disabled={deleting}>
              Cancel
            </Button>
            <Button onClick={handleDelete} disabled={deleting} className="flex-1 bg-red-500 hover:bg-red-600 text-white">
              {deleting ? "Deleting…" : "Delete"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
