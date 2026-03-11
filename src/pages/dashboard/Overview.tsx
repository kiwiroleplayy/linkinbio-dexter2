import { useAuth } from "@/contexts/AuthContext";
import { motion } from "framer-motion";
import { Pencil, User, Hash, Eye, CheckCircle2, Upload, FileText, Link2, Shield, MessageSquare } from "lucide-react";

const completionSteps = [
  { label: "Upload An Avatar", icon: Upload, key: "avatar" },
  { label: "Add A Description", icon: FileText, key: "description" },
  { label: "Link Discord Account", icon: MessageSquare, key: "discord" },
  { label: "Add Socials", icon: Link2, key: "socials" },
  { label: "Enable 2FA", icon: Shield, key: "2fa" },
];

export default function Overview() {
  const { profile } = useAuth();

  const isDone = (key: string) => {
    if (!profile) return false;
    switch (key) {
      case "avatar": return !!profile.avatar_url;
      case "description": return !!profile.description;
      case "discord": return profile.discord_connected;
      default: return false;
    }
  };

  const completionPct = Math.round((completionSteps.filter(s => isDone(s.key)).length / completionSteps.length) * 100);

  return (
    <div className="space-y-6 max-w-7xl">
      <h1 className="text-xl font-bold text-foreground">Account Overview</h1>

      <div className="grid grid-cols-4 gap-4">
        {[
          { label: "Username", value: profile?.username || "—", sub: "Change available now", icon: Pencil },
          { label: "Alias", value: "Unavailable", sub: "Premium Only", icon: User },
          { label: "Email", value: profile?.email || "—", sub: `Joined ${profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : "—"}`, icon: Hash },
          { label: "Profile Views", value: "—", sub: "View analytics for details", icon: Eye },
        ].map((card, i) => (
          <motion.div key={card.label} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="glass rounded-xl p-4 border border-border/50">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-medium text-primary">{card.label}</span>
              <card.icon className="w-4 h-4 text-muted-foreground" />
            </div>
            <p className="text-lg font-bold text-foreground truncate">{card.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{card.sub}</p>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-4">
          <h2 className="text-lg font-semibold text-foreground">Account Statistics</h2>
          <div className="glass rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-foreground">Profile Completion</span>
              <span className="text-xs text-muted-foreground">{completionPct}% completed</span>
            </div>
            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-success to-primary rounded-full transition-all" style={{ width: `${completionPct}%` }} />
            </div>
          </div>

          {completionPct < 100 && (
            <div className="glass rounded-xl p-4">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-warning">⚠️</span>
                <div>
                  <p className="text-sm font-medium text-foreground">Your profile isn't complete yet!</p>
                  <p className="text-xs text-muted-foreground">Complete your profile to make it more discoverable.</p>
                </div>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {completionSteps.map((step) => (
                  <div key={step.label} className="flex items-center gap-1.5 text-xs">
                    <CheckCircle2 className={`w-4 h-4 ${isDone(step.key) ? "text-success" : "text-muted-foreground"}`} />
                    <span className={isDone(step.key) ? "text-foreground" : "text-muted-foreground"}>{step.label}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <h2 className="text-lg font-semibold text-foreground">Account Analytics <span className="ml-2 text-xs bg-primary/10 text-primary px-2 py-0.5 rounded-full">View More</span></h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="glass rounded-xl p-4">
              <p className="text-sm font-medium text-foreground mb-2">Visitor Devices <span className="text-muted-foreground">in the last 7 days</span></p>
              <div className="h-32 flex items-center justify-center text-sm text-muted-foreground">No device data yet</div>
            </div>
            <div className="glass rounded-xl p-4">
              <p className="text-sm font-medium text-foreground mb-2">Profile Views <span className="text-muted-foreground">in the last 7 days</span></p>
              <div className="h-32 flex items-center justify-center text-sm text-muted-foreground">Chart placeholder</div>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="glass rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-1">Manage your account</h3>
            <p className="text-xs text-muted-foreground mb-3">Change your email, username and more.</p>
            <div className="space-y-1">
              {[
                { icon: Pencil, label: "Change Username" },
                { icon: User, label: "Change Display Name" },
                { icon: "💎", label: "Want more? Unlock with Premium", accent: true },
                { icon: "⚙️", label: "Account Settings" },
              ].map((item) => (
                <button key={item.label}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs transition-colors ${
                    typeof item.icon === "string" ? "text-premium hover:bg-premium/10" : "text-foreground hover:bg-muted"
                  }`}>
                  {typeof item.icon === "string" ? <span>{item.icon}</span> : <item.icon className="w-3.5 h-3.5" />}
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="glass rounded-xl p-4">
            <h3 className="text-sm font-semibold text-foreground mb-1">Connections</h3>
            <p className="text-xs text-muted-foreground mb-3">Link your Discord account to biolinks</p>
            <div className="flex items-center gap-2">
              {profile?.discord_connected ? (
                <>
                  <button className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg bg-success/10 text-success text-xs border border-success/20">
                    <MessageSquare className="w-3.5 h-3.5" /> Discord Connected
                  </button>
                  <button className="p-2 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors">✕</button>
                </>
              ) : (
                <button className="flex-1 flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 text-primary text-xs border border-primary/20">
                  <MessageSquare className="w-3.5 h-3.5" /> Connect Discord
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
