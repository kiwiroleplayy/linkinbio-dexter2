import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { motion, AnimatePresence } from "framer-motion";
import { Pencil, Trash2, GripVertical, Plus } from "lucide-react";
import { toast } from "sonner";

const socialIcons = [
  { name: "Snapchat", color: "bg-yellow-400" },
  { name: "YouTube", color: "bg-red-500" },
  { name: "Discord", color: "bg-indigo-500" },
  { name: "Spotify", color: "bg-green-500" },
  { name: "Instagram", color: "bg-pink-500" },
  { name: "X", color: "bg-foreground" },
  { name: "TikTok", color: "bg-foreground" },
  { name: "Telegram", color: "bg-blue-400" },
  { name: "SoundCloud", color: "bg-orange-500" },
  { name: "GitHub", color: "bg-foreground" },
  { name: "PayPal", color: "bg-blue-600" },
  { name: "Twitch", color: "bg-purple-500" },
  { name: "Reddit", color: "bg-orange-600" },
  { name: "LinkedIn", color: "bg-blue-700" },
  { name: "Pinterest", color: "bg-red-600" },
  { name: "Facebook", color: "bg-blue-500" },
  { name: "Threads", color: "bg-foreground" },
  { name: "Gmail", color: "bg-red-400" },
  { name: "Email", color: "bg-muted-foreground" },
];

interface SocialLink {
  id: string;
  platform: string;
  url: string;
  display_order: number;
}

export default function Links() {
  const { user } = useAuth();
  const [links, setLinks] = useState<SocialLink[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editUrl, setEditUrl] = useState("");

  useEffect(() => {
    if (user) loadLinks();
  }, [user]);

  const loadLinks = async () => {
    const resp = await fetch(`/api/social-links?userId=${user!.id}`);
    if (resp.ok) setLinks(await resp.json());
    setLoading(false);
  };

  const addLink = async (platform: string) => {
    const resp = await fetch("/api/social-links", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
      body: JSON.stringify({ user_id: user!.id, platform, url: "", display_order: links.length }),
    });
    if (!resp.ok) { toast.error(await resp.text()); return; }
    const data = await resp.json();
    setLinks([...links, data]);
    setEditingId(data.id);
    setEditUrl("");
  };

  const saveLink = async (id: string) => {
    const resp = await fetch(`/api/social-links/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
      body: JSON.stringify({ url: editUrl }),
    });
    if (!resp.ok) toast.error(await resp.text());
    else {
      setLinks(links.map(l => l.id === id ? { ...l, url: editUrl } : l));
      setEditingId(null);
      toast.success("Link saved!");
    }
  };

  const removeLink = async (id: string) => {
    const resp = await fetch(`/api/social-links/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
    });
    if (!resp.ok) toast.error(await resp.text());
    else setLinks(links.filter(l => l.id !== id));
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6 max-w-5xl">
      <div>
        <h1 className="text-xl font-bold text-foreground flex items-center gap-2">🔗 Link your social media profiles.</h1>
        <p className="text-sm text-muted-foreground">Pick a social media to add to your profile.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {socialIcons.map((social) => (
          <motion.button key={social.name} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.95 }}
            onClick={() => addLink(social.name)}
            className={`w-10 h-10 rounded-xl ${social.color} flex items-center justify-center text-xs font-bold text-primary-foreground hover:shadow-lg transition-shadow`}
            title={social.name}>
            {social.name.charAt(0)}
          </motion.button>
        ))}
        <motion.button whileHover={{ scale: 1.1 }} onClick={() => addLink("Custom URL")}
          className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center text-foreground hover:bg-muted/80 transition-colors">
          <Plus className="w-4 h-4" />
        </motion.button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <AnimatePresence>
          {links.map((link) => (
            <motion.div key={link.id} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="glass rounded-xl p-4 flex items-start gap-3">
              <GripVertical className="w-4 h-4 text-muted-foreground mt-1 cursor-grab" />
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-sm font-semibold text-foreground">{link.platform}</h3>
                  <div className="flex gap-1">
                    <button onClick={() => { setEditingId(link.id); setEditUrl(link.url); }}
                      className="p-1 rounded-md hover:bg-muted transition-colors"><Pencil className="w-3.5 h-3.5 text-muted-foreground" /></button>
                    <button onClick={() => removeLink(link.id)}
                      className="p-1 rounded-md hover:bg-destructive/10 transition-colors"><Trash2 className="w-3.5 h-3.5 text-destructive" /></button>
                  </div>
                </div>
                {editingId === link.id ? (
                  <div className="flex gap-2">
                    <input value={editUrl} onChange={e => setEditUrl(e.target.value)} placeholder="Enter URL..."
                      className="flex-1 bg-input border border-border rounded-lg px-3 py-1.5 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
                    <button onClick={() => saveLink(link.id)} className="px-3 py-1.5 text-xs rounded-lg bg-primary text-primary-foreground">Save</button>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground truncate">{link.url || "Click edit to add URL"}</p>
                )}
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {links.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <p className="text-sm">No links added yet. Click a social icon above to get started!</p>
        </div>
      )}
    </div>
  );
}
