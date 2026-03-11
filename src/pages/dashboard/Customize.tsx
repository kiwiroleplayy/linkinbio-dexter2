import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Upload } from "lucide-react";
import { toast } from "sonner";

export default function Customize() {
  const { user, profile, refreshProfile } = useAuth();

  const [customization, setCustomization] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // local form state for fields that come from profile
  const [descriptionValue, setDescriptionValue] = useState("");
  const [locationValue, setLocationValue] = useState("");

  // sync local state when profile loads
  useEffect(() => {
    if (profile) {
      setDescriptionValue(profile.description || "");
      setLocationValue(profile.location || "");
    }
  }, [profile]);

  useEffect(() => {
    if (!user) return;
    loadCustomization();
  }, [user]);

  const loadCustomization = async () => {
    try {
      if (!user) return;

      const token = localStorage.getItem("token");
      console.log("Loading customization with token:", token ? "exists" : "missing");

      const resp = await fetch(`/api/profile-customization/${user.id}`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

      if (!resp.ok) {
        const errorText = await resp.text();
        console.error("Failed to load customization:", resp.status, errorText);
        setCustomization({});
        return;
      }

      const data = await resp.json();
      setCustomization(data || {});
    } catch (err) {
      console.error("Customization load error:", err);
      setCustomization({});
    } finally {
      setLoading(false);
    }
  };

  const updateField = (field: string, value: any) => {
    setCustomization((prev: any) => ({
      ...prev,
      [field]: value,
    }));
  };

  const save = async () => {
    if (!user) return;

    setSaving(true);

    try {
      const { id, created_at, updated_at, ...updates } = customization;
      
      console.log("Current customization state:", customization);
      console.log("Updates to save:", updates);
      console.log("User ID:", user.id);
      
      if (Object.keys(updates).length === 0) {
        console.log("No changes to save");
        toast.info("No changes to save");
        return;
      }

      const resp = await fetch(`/api/profile-customization/${user.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(updates),
      });

      console.log("Save response status:", resp.status);
      
      if (!resp.ok) {
        const errorText = await resp.text();
        console.error("Save error:", resp.status, errorText);
        toast.error(`Save failed: ${errorText}`);
      } else {
        toast.success("Customization saved!");
      }
    } catch (err) {
      console.error("Save error:", err);
      toast.error("Failed to save customization");
    } finally {
      setSaving(false);
    }
  };

  const updateDescription = async (desc: string) => {
    if (!user) return;

    await fetch(`/api/profiles/me`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ description: desc }),
    });

    refreshProfile();
  };

  const updateLocation = async (loc: string) => {
    if (!user) return;

    await fetch(`/api/profiles/me`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("token")}`,
      },
      body: JSON.stringify({ location: loc }),
    });

    refreshProfile();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) {
    return <div className="text-center text-sm text-muted-foreground">Not logged in</div>;
  }

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-foreground">Assets Uploader</h1>

        <button
          onClick={save}
          disabled={saving}
          className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save All Changes"}
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {["Background", "Audio", "Profile Avatar", "Custom Cursor"].map((label) => (
          <div key={label} className="glass rounded-xl p-4">
            <p className="text-sm font-medium text-foreground mb-3">{label}</p>

            <div className="h-24 rounded-lg bg-muted/50 flex items-center justify-center border border-dashed border-border hover:border-primary/50 transition-colors cursor-pointer">
              <Upload className="w-6 h-6 text-muted-foreground" />
            </div>
          </div>
        ))}
      </div>

      <h2 className="text-lg font-semibold text-foreground">General Customization</h2>

      <div className="grid grid-cols-3 gap-4">
        <div className="glass rounded-xl p-4 space-y-3">
          <div>
            <label className="text-xs text-muted-foreground block mb-1">
              Description
            </label>

            <input
              value={descriptionValue}
              onChange={(e) => setDescriptionValue(e.target.value)}
              onBlur={(e) => updateDescription(e.target.value)}
              className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="text-xs text-muted-foreground block mb-1">
              Background Effects
            </label>

            <select
              value={customization.background_effect || "none"}
              onChange={(e) => updateField("background_effect", e.target.value)}
              className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm"
            >
              <option value="none">None</option>
              <option value="rain">Rain</option>
              <option value="particles">Particles</option>
              <option value="snow">Snow</option>
            </select>
          </div>
        </div>

        <div className="glass rounded-xl p-4 space-y-3">
          <div>
            <label className="text-xs text-muted-foreground block mb-1">
              Username Effects
            </label>

            <select
              value={customization.username_effect || "none"}
              onChange={(e) => updateField("username_effect", e.target.value)}
              className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm"
            >
              <option value="none">None</option>
              <option value="glow">Glow</option>
              <option value="rainbow">Rainbow</option>
              <option value="pulse">Pulse</option>
            </select>
          </div>
        </div>

        <div className="glass rounded-xl p-4 space-y-3">
          <div>
            <label className="text-xs text-muted-foreground block mb-1">
              Location
            </label>

            <input
              value={locationValue}
              onChange={(e) => setLocationValue(e.target.value)}
              onBlur={(e) => updateLocation(e.target.value)}
              className="w-full bg-input border border-border rounded-lg px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>
    </div>
  );
}