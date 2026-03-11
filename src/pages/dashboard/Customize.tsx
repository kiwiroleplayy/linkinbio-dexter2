import { useState, useEffect, useRef } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { Upload, X, Music, Image, MousePointer } from "lucide-react";
import { toast } from "sonner";

export default function Customize() {
  const { user, profile, refreshProfile } = useAuth();

  const [customization, setCustomization] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const avatarInputRef = useRef<HTMLInputElement>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);
  const cursorInputRef = useRef<HTMLInputElement>(null);
  const backgroundInputRef = useRef<HTMLInputElement>(null);

  const [uploading, setUploading] = useState<{ [key: string]: boolean }>({});
  const [uploadedFiles, setUploadedFiles] = useState<{ [key: string]: string }>({});

  const [descriptionValue, setDescriptionValue] = useState("");
  const [locationValue, setLocationValue] = useState("");

  useEffect(() => {
    if (profile) {
      setDescriptionValue(profile.description || "");
      setLocationValue(profile.location || "");
    }
  }, [profile]);

  useEffect(() => {
    setUploadedFiles({
      avatar: profile?.avatar_url || "",
      audio: customization.audio_url || "",
      cursor: customization.custom_cursor_url || "",
      background: customization.background_url || ""
    });
    console.log('Updated uploadedFiles:', {
      avatar: profile?.avatar_url || "",
      audio: customization.audio_url || "",
      cursor: customization.custom_cursor_url || "",
      background: customization.background_url || ""
    });
  }, [profile, customization]);

  useEffect(() => {
    if (!user) return;
    loadCustomization();
  }, [user]);

  const loadCustomization = async () => {
    try {
      const token = localStorage.getItem("token");

      const resp = await fetch(`/api/profile-customization/${user.id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!resp.ok) {
        setCustomization({});
        return;
      }

      const data = await resp.json();
      setCustomization(data || {});
    } catch (err) {
      console.error(err);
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

  const handleFileSelect = (type: string) => {
    const refs: any = {
      avatar: avatarInputRef,
      audio: audioInputRef,
      cursor: cursorInputRef,
      background: backgroundInputRef,
    };

    refs[type]?.current?.click();
  };

  const handleFileUpload = async (type: string, file: File) => {
    if (!file) return;

    setUploading((prev) => ({ ...prev, [type]: true }));

    try {
      if (file.size > 10 * 1024 * 1024) {
        throw new Error("Max file size 10MB");
      }

      const formData = new FormData();
      formData.append("file", file);

      const token = localStorage.getItem("token");

      const resp = await fetch("/api/uploads", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const result = await resp.json();

      if (!resp.ok) throw new Error(result.error);

      const fileUrl = result.publicUrl;

      if (type === "avatar") {
        await fetch(`/api/profiles/me`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ avatar_url: fileUrl }),
        });

        refreshProfile();
      } else {
        const fieldMap: any = {
          audio: "audio_url",
          cursor: "custom_cursor_url",
          background: "background_url",
        };

        updateField(fieldMap[type], fileUrl);
      }

      setUploadedFiles((prev) => ({ ...prev, [type]: fileUrl }));

      toast.success(`${type} uploaded`);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setUploading((prev) => ({ ...prev, [type]: false }));
    }
  };

  const removeFile = async (type: string) => {
    const token = localStorage.getItem("token");

    try {
      if (type === "avatar") {
        await fetch(`/api/profiles/me`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ avatar_url: null }),
        });

        refreshProfile();
      } else {
        const fieldMap: any = {
          audio: "audio_url",
          cursor: "custom_cursor_url",
          background: "background_url",
        };

        updateField(fieldMap[type], null);
      }

      setUploadedFiles((prev) => ({ ...prev, [type]: "" }));

      toast.success(`${type} removed`);
    } catch {
      toast.error("Failed removing file");
    }
  };

  const save = async () => {
    setSaving(true);

    try {
      const { id, created_at, updated_at, ...updates } = customization;

      const resp = await fetch(`/api/profile-customization/${user.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: JSON.stringify(updates),
      });

      if (!resp.ok) {
        const err = await resp.text();
        toast.error(err);
      } else {
        toast.success("Customization saved");
      }
    } catch {
      toast.error("Save failed");
    } finally {
      setSaving(false);
    }
  };

  const updateDescription = async (value: string) => {
    const token = localStorage.getItem("token");

    await fetch(`/api/profiles/me`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ description: value }),
    });

    refreshProfile();
  };

  const updateLocation = async (value: string) => {
    const token = localStorage.getItem("token");

    await fetch(`/api/profiles/me`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ location: value }),
    });

    refreshProfile();
  };

  if (loading) {
    return <div className="p-10">Loading...</div>;
  }

  return (
    <div className="space-y-6 max-w-7xl">

      <div className="flex justify-between">
        <h1 className="text-xl font-bold">Assets Uploader</h1>

        <button
          onClick={save}
          disabled={saving}
          className="px-4 py-2 bg-primary rounded"
        >
          {saving ? "Saving..." : "Save All Changes"}
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

        {[
          { key: "background", label: "Background", icon: Image },
          { key: "audio", label: "Audio", icon: Music },
          { key: "avatar", label: "Avatar", icon: Image },
          { key: "cursor", label: "Cursor", icon: MousePointer },
        ].map(({ key, label, icon: Icon }) => (

          <div key={key} className="p-4 border rounded-lg">

            <p className="text-sm mb-2">{label}</p>

            <div
              className="h-24 border flex items-center justify-center cursor-pointer"
              onClick={() => handleFileSelect(key)}
            >

              {uploading[key] ? (
                "Uploading..."
              ) : uploadedFiles[key] ? (
                <div className="relative w-full h-full">

                  {key === "audio" ? (
                    <div className="flex items-center justify-center h-full">
                      <Icon />
                    </div>
                  ) : (
                    <img
                      src={uploadedFiles[key] ? `http://localhost:3001${uploadedFiles[key]}` : ''}
                      alt={label}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        console.error('Image failed to load:', uploadedFiles[key]);
                        e.currentTarget.style.display = 'none';
                      }}
                      onLoad={() => {
                        console.log('Image loaded successfully:', uploadedFiles[key]);
                      }}
                    />
                  )}

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(key);
                    }}
                    className="absolute top-1 right-1"
                  >
                    <X size={14} />
                  </button>

                </div>
              ) : (
                <Icon />
              )}

            </div>

            <input
              ref={
                key === "avatar"
                  ? avatarInputRef
                  : key === "audio"
                  ? audioInputRef
                  : key === "cursor"
                  ? cursorInputRef
                  : backgroundInputRef
              }
              type="file"
              accept={{
                avatar: 'image/*',
                audio: 'audio/*',
                cursor: 'image/*,.cur',
                background: 'image/*,video/*'
              }[key]}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFileUpload(key, file);
              }}
            />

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
              <option value="particles">Particles</option>
              <option value="rain">Rain</option>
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