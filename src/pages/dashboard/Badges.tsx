import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { motion } from "framer-motion";
import { Crown } from "lucide-react";
import { toast } from "sonner";

interface Badge {
  id: string;
  name: string;
  description: string | null;
  icon: string | null;
  color: string | null;
  is_premium: boolean;
  badge_type?: 'free' | 'premium' | 'developer' | 'early_supporter';
  admin_only?: boolean;
}

export default function Badges() {
  const { user } = useAuth();
  const [badges, setBadges] = useState<Badge[]>([]);
  const [userBadgeIds, setUserBadgeIds] = useState<Set<string>>(new Set());
  const [isOwner, setIsOwner] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const loadData = async () => {
    const [resAll, resMine, resOwner] = await Promise.all([
      fetch("/api/badges"),
      fetch("/api/user-badges", { headers: { Authorization: `Bearer ${localStorage.getItem("token")}` } }),
      fetch("/api/check-owner", { 
        method: 'POST',
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      }),
    ]);
    const allBadges = await resAll.json();
    const myBadges = await resMine.json();
    const ownerData = await resOwner.json();
    
    console.log("All badges:", allBadges);
    console.log("My badges:", myBadges);
    console.log("Is owner:", ownerData.isOwner);
    console.log("Is admin:", ownerData.isAdmin);
    
    setBadges(allBadges);
    setUserBadgeIds(new Set(myBadges.map((b: any) => b.badge_id)));
    setIsOwner(ownerData.isOwner);
    setIsAdmin(ownerData.isAdmin || false);
    setEmailVerified(ownerData.emailVerified || false);
    setLoading(false);
  };

  const toggleBadge = async (badgeId: string) => {
    const badge = badges.find(b => b.id === badgeId);
    console.log("Toggle badge:", { badgeId, badge });
    
    // Check if badge is admin-only
    if (badge?.admin_only) {
      console.log("Badge is admin-only, blocking...");
      toast.error("This badge is only available for administrators");
      return;
    }
    
    // Check if badge is developer/early supporter
    if (badge?.badge_type === 'developer') {
      console.log("Badge is developer, checking owner status...");
      if (!isOwner) {
        console.log("User is not owner, blocking...");
        toast.error("This badge is only available for owner");
        return;
      }
    }
    
    if (badge?.badge_type === 'early_supporter' || (badge?.name && badge.name.toLowerCase().includes('early'))) {
      console.log("Badge is early supporter, blocking...");
      toast.error("This badge requires special access");
      return;
    }
    
    // Check if badge is premium (but not free)
    if (badge?.is_premium && badge.badge_type !== 'free') {
      console.log("Badge is premium, checking user premium status...");
      // Check if user has premium
      const profileResp = await fetch(`/api/profiles/me`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      if (profileResp.ok) {
        const profile = await profileResp.json();
        console.log("User profile:", profile);
        console.log("User is_premium:", profile.is_premium);
        if (!profile.is_premium || profile.is_premium === 0) {
          console.log("User is not premium, blocking...");
          toast.error("Premium badge requires premium subscription");
          return;
        }
      } else {
        console.log("Failed to fetch profile");
        toast.error("Failed to check premium status");
        return;
      }
    }
    
    console.log("Proceeding with badge toggle...");
    if (userBadgeIds.has(badgeId)) {
      await fetch(`/api/user-badges/${badgeId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
      });
      setUserBadgeIds(prev => { const s = new Set(prev); s.delete(badgeId); return s; });
      toast.success("Badge removed");
    } else {
      const resp = await fetch("/api/user-badges", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${localStorage.getItem("token")}` },
        body: JSON.stringify({ badgeId }),
      });
      if (!resp.ok) {
        const error = await resp.text();
        console.error("Badge add error:", error);
        toast.error(error);
      } else {
        setUserBadgeIds(prev => new Set(prev).add(badgeId));
        toast.success("Badge added!");
      }
    }
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>;

  return (
    <div className="space-y-6 max-w-7xl">
      <h1 className="text-xl font-bold text-foreground">All Badges</h1>

      {/* Free Badges */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">Free Badges</h2>
        <div className="grid grid-cols-3 gap-3">
          {badges.filter(b => 
            (b.badge_type === 'free' || !b.badge_type) && 
            !b.is_premium && 
            !b.admin_only &&
            b.badge_type !== 'developer' && 
            b.badge_type !== 'early_supporter'
          ).map((badge, i) => {
            const enabled = userBadgeIds.has(badge.id);
            return (
              <motion.div key={badge.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className={`glass rounded-xl p-3 flex items-center gap-3 border cursor-pointer transition-all ${
                  enabled ? "border-primary/40 bg-primary/5" : "border-border/50 hover:border-border"
                }`}
                onClick={() => toggleBadge(badge.id)}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-lg"
                  style={{ backgroundColor: `${badge.color}20` }}>
                  {badge.icon || "🏆"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground flex items-center gap-1">
                    {badge.name}
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate">{badge.description}</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  enabled ? "border-primary bg-primary" : "border-muted-foreground"
                }`}>
                  {enabled && <span className="text-primary-foreground text-[10px]">✓</span>}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Premium Badges */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
          <Crown className="w-5 h-5 text-premium" /> Premium Badges
        </h2>
        <div className="grid grid-cols-3 gap-3">
          {badges.filter(b => 
            b.badge_type === 'premium' || 
            (b.is_premium && !b.badge_type)
          ).map((badge, i) => {
            const enabled = userBadgeIds.has(badge.id);
            return (
              <motion.div key={badge.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className={`glass rounded-xl p-3 flex items-center gap-3 border transition-all opacity-60 cursor-not-allowed ${
                  enabled ? "border-premium/40 bg-premium/5" : "border-border/50"
                }`}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-lg"
                  style={{ backgroundColor: `${badge.color}20` }}>
                  {badge.icon || "🏆"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground flex items-center gap-1">
                    {badge.name}
                    <Crown className="w-3 h-3 text-premium" />
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate">{badge.description}</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  enabled ? "border-premium bg-premium" : "border-muted-foreground"
                }`}>
                  {enabled && <span className="text-premium-foreground text-[10px]">✓</span>}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Early Supporter Badges */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
          ⭐ Early Supporter Badges
        </h2>
        <div className="grid grid-cols-3 gap-3">
          {badges.filter(b => b.badge_type === 'early_supporter').map((badge, i) => {
            const enabled = userBadgeIds.has(badge.id);
            return (
              <motion.div key={badge.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className={`glass rounded-xl p-3 flex items-center gap-3 border transition-all opacity-50 cursor-not-allowed ${
                  enabled ? "border-yellow-500/40 bg-yellow-500/5" : "border-border/50"
                }`}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-lg"
                  style={{ backgroundColor: `${badge.color}20` }}>
                  {badge.icon || "🏆"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground flex items-center gap-1">
                    {badge.name}
                    <span className="text-xs text-yellow-500">⭐</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate">{badge.description}</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  enabled ? "border-yellow-500 bg-yellow-500" : "border-muted-foreground"
                }`}>
                  {enabled && <span className="text-yellow-500 text-[10px]">✓</span>}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Special Badges */}
      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
          🔒 Special Badges
        </h2>
        <div className="grid grid-cols-3 gap-3">
          {badges.filter(b => 
            b.badge_type === 'developer' || 
            b.admin_only
          ).map((badge, i) => {
            const enabled = userBadgeIds.has(badge.id);
            return (
              <motion.div key={badge.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className={`glass rounded-xl p-3 flex items-center gap-3 border transition-all opacity-50 cursor-not-allowed ${
                  enabled ? "border-red-500/40 bg-red-500/5" : "border-border/50"
                }`}>
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-lg"
                  style={{ backgroundColor: `${badge.color}20` }}>
                  {badge.icon || "🏆"}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-foreground flex items-center gap-1">
                    {badge.name}
                    <span className="text-xs text-red-500">🔒</span>
                  </p>
                  <p className="text-[10px] text-muted-foreground truncate">{badge.description}</p>
                </div>
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                  enabled ? "border-red-500 bg-red-500" : "border-muted-foreground"
                }`}>
                  {enabled && <span className="text-red-500 text-[10px]">✓</span>}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl p-4 bg-gradient-to-r from-premium/20 to-primary/20 border border-premium/20">
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
          <Crown className="w-5 h-5 text-premium" /> Upgrade to Premium
        </h2>
        <p className="text-sm text-muted-foreground mt-1">With Premium you can reorder, recolor, and toggle each badge individually.</p>
        <button className="mt-3 px-4 py-2 rounded-lg bg-premium text-premium-foreground text-sm hover:bg-premium/90 transition-colors">Upgrade Now</button>
      </div>
    </div>
  );
}
