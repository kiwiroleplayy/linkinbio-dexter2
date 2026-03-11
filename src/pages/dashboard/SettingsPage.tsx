import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

export default function SettingsPage() {
  const { profile, logout, refreshProfile } = useAuth();
  const [username, setUsername] = useState(profile?.username || "");
  const [displayName, setDisplayName] = useState(profile?.display_name || "");
  const [showEmail, setShowEmail] = useState(false);
  const [mfa, setMfa] = useState(false);
  const [saving, setSaving] = useState(false);

  const saveProfile = async () => {
    if (!profile) return;
    setSaving(true);
    const token = localStorage.getItem("token");
    const resp = await fetch("/api/profiles/me", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ username, display_name: displayName }),
    });
    setSaving(false);
    if (!resp.ok) {
      const err = await resp.text();
      toast.error(err);
    } else {
      toast.success("Profile updated!");
      await refreshProfile();
    }
  };

  const handleLogout = async () => {
    await logout();
  };

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <h1 className="text-xl font-bold text-foreground text-center">Account Settings</h1>

      <div className="glass rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-foreground">General Information</h2>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Username</label>
          <input value={username} onChange={e => setUsername(e.target.value)}
            className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Display Name</label>
          <input value={displayName} onChange={e => setDisplayName(e.target.value)}
            className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring" />
        </div>
        <div>
          <label className="text-xs text-muted-foreground block mb-1">Email</label>
          <div className="flex items-center gap-2">
            <input type={showEmail ? "text" : "password"} value={profile?.email || ""} readOnly
              className="flex-1 bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground" />
            <button onClick={() => setShowEmail(!showEmail)} className="text-muted-foreground hover:text-foreground">
              {showEmail ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>
        <button onClick={saveProfile} disabled={saving}
          className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:bg-primary/90 transition-colors disabled:opacity-50">
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>

      <div className="glass rounded-xl p-6">
        <h2 className="text-sm font-semibold text-foreground mb-3">Language Settings</h2>
        <select className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm text-foreground">
          <option>🇺🇸 English (US)</option><option>🇪🇸 Español</option><option>🇫🇷 Français</option>
        </select>
      </div>

      <div className="glass rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-foreground">Security Settings</h2>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-foreground">Multi-factor authentication</p>
            <p className="text-xs text-muted-foreground">Adds a layer of security to your account</p>
          </div>
          <button onClick={() => setMfa(!mfa)}
            className={`w-10 h-5 rounded-full transition-colors ${mfa ? "bg-primary" : "bg-muted"}`}>
            <div className={`w-4 h-4 rounded-full bg-foreground transition-transform ${mfa ? "translate-x-5" : "translate-x-0.5"}`} />
          </button>
        </div>
      </div>

      <div className="glass rounded-xl p-6 space-y-2">
        <h2 className="text-sm font-semibold text-foreground mb-3">Account Actions</h2>
        {["Change Password", "Delete Account"].map((action) => (
          <button key={action} className="w-full py-2 rounded-lg bg-muted text-foreground text-sm hover:bg-muted/80 transition-colors">
            {action}
          </button>
        ))}
        <button onClick={handleLogout} className="w-full py-2 rounded-lg bg-destructive/20 text-destructive text-sm hover:bg-destructive/30 transition-colors mt-2">
          ↪ Logout
        </button>
      </div>
    </div>
  );
}
