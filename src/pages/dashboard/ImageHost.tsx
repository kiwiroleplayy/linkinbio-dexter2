import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { Upload, X, Copy, Trash2, Image as ImageIcon, Check } from "lucide-react";
import { toast } from "sonner";

interface UploadedFile {
  id: string;
  file_name: string;
  original_name: string;
  file_size: number;
  mime_type: string;
  public_url: string;
  created_at: string;
}

export default function ImageHost() {
  const { user } = useAuth();
  const [open, setOpen] = useState(true);
  const [files, setFiles] = useState<UploadedFile[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (user) loadFiles();
  }, [user]);

  const loadFiles = async () => {
    const token = localStorage.getItem("token");
    const resp = await fetch("/api/uploads", {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resp.ok) {
      const data = await resp.json();
      setFiles(data);
    }
  };

  const uploadFile = async (file: File) => {
    if (file.size > 10 * 1024 * 1024) { toast.error("Max file size is 10MB"); return; }
    const allowed = ["image/png", "image/jpeg", "image/gif", "image/webp"];
    if (!allowed.includes(file.type)) { toast.error("Only PNG, JPG, GIF, WEBP allowed"); return; }

    setUploading(true);
    const ext = file.name.split(".").pop();
    const fileName = `${crypto.randomUUID()}.${ext}`;

    const token = localStorage.getItem("token");
    const fd = new FormData();
    fd.append("file", file, fileName);

    const resp = await fetch("/api/uploads", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    });

    if (!resp.ok) { toast.error(await resp.text()); setUploading(false); return; }
    const data = await resp.json();

    setUploading(false);
    const newFile = {
      id: data.id,
      file_name: fileName,
      original_name: file.name,
      file_size: file.size,
      mime_type: file.type,
      public_url: data.publicUrl,
      created_at: new Date().toISOString(),
    };
    setFiles([newFile, ...files]);
    toast.success("File uploaded!");
  };

  const copyLink = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopied(url);
    setTimeout(() => setCopied(null), 2000);
    toast.success("Link copied!");
  };

  const deleteFile = async (file: UploadedFile) => {
    const token = localStorage.getItem("token");
    await fetch(`/api/uploads/${file.id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    setFiles(files.filter(f => f.id !== file.id));
    toast.success("File deleted");
  };

  return (
    <div className="flex items-center justify-center min-h-[70vh]">
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-2xl glass rounded-2xl p-6 relative">
            <button onClick={() => setOpen(false)} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
              <X className="w-5 h-5" />
            </button>
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <ImageIcon className="w-7 h-7 text-primary" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Image Host</h2>
              <p className="text-sm text-muted-foreground mt-1">Upload and host your images securely</p>
            </div>

            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => { e.preventDefault(); setDragOver(false); if (e.dataTransfer.files[0]) uploadFile(e.dataTransfer.files[0]); }}
              onClick={() => {
                const input = document.createElement("input");
                input.type = "file";
                input.accept = "image/*";
                input.onchange = (e) => { const f = (e.target as HTMLInputElement).files?.[0]; if (f) uploadFile(f); };
                input.click();
              }}
              className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer mb-6 ${
                dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
              }`}>
              {uploading ? (
                <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
              ) : (
                <>
                  <Upload className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
                  <p className="text-sm text-foreground font-medium">Drag & drop or click to upload</p>
                  <p className="text-xs text-muted-foreground mt-1">PNG, JPG, GIF, WEBP up to 10MB</p>
                </>
              )}
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto">
              {files.map((file) => (
                <div key={file.id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/50">
                  <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center overflow-hidden">
                    <img src={file.public_url} alt="" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">{file.original_name}</p>
                    <p className="text-[10px] text-muted-foreground">{(file.file_size / 1024).toFixed(0)} KB</p>
                  </div>
                  <button onClick={() => copyLink(file.public_url)}
                    className="p-2 rounded-lg hover:bg-muted transition-colors text-muted-foreground hover:text-foreground">
                    {copied === file.public_url ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
                  </button>
                  <button onClick={() => deleteFile(file)}
                    className="p-2 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {!open && (
        <button onClick={() => setOpen(true)} className="px-6 py-3 rounded-xl bg-primary text-primary-foreground font-medium hover:bg-primary/90 transition-colors">
          <ImageIcon className="w-4 h-4 inline mr-2" /> Open Image Host
        </button>
      )}
    </div>
  );
}
