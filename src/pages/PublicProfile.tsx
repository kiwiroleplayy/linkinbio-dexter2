import { useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin, ExternalLink } from "lucide-react";
import { useState, useEffect } from "react";

interface ProfileData {
  username: string;
  display_name: string | null;
  description: string | null;
  avatar_url: string | null;
  location: string | null;
  discord_connected: boolean;
  discord_username: string | null;
  user_id: string;
}

interface CustomizationData {
  background_effect: string;
  username_effect: string;
  profile_opacity: number;
  accent_color: string;
  text_color: string;
  primary_color: string;
  background_color: string;
  background_url?: string;
  audio_url?: string;
  custom_cursor_url?: string;
}

interface LinkData {
  id: string;
  platform: string;
  url: string;
}

interface BadgeData {
  name: string;
  icon: string;
  color: string;
}

const platformIcons: Record<string, string> = {
  Discord: "💬", YouTube: "▶️", X: "🐦", Twitter: "🐦", GitHub: "💻", Instagram: "📷",
  TikTok: "🎵", Spotify: "🎧", Twitch: "🎮", Reddit: "🤖", LinkedIn: "💼",
  Facebook: "📘", Telegram: "✈️", PayPal: "💰", Email: "📧", Gmail: "📧",
  "Custom URL": "🔗", Snapchat: "👻", Pinterest: "📌", SoundCloud: "🔊", Threads: "🧵",
};

export default function PublicProfile() {
  const { username } = useParams();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [customization, setCustomization] = useState<CustomizationData | null>(null);
  const [links, setLinks] = useState<LinkData[]>([]);
  const [badges, setBadges] = useState<BadgeData[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    loadProfile();
  }, [username]);

  const loadProfile = async () => {
    const resp = await fetch(`/api/profiles/${username}`);

    if (!resp.ok) {
      setNotFound(true);
      setLoading(false);
      return;
    }

    const profileData: ProfileData = await resp.json();
    setProfile(profileData);

    const [custResp, linksResp, badgesResp] = await Promise.all([
      fetch(`/api/public/profile-customization/${profileData.user_id}`),
      fetch(`/api/social-links?userId=${profileData.user_id}`),
      fetch(`/api/public/user-badges/${profileData.user_id}`),
    ]);

    if (custResp.ok) setCustomization(await custResp.json());
    if (linksResp.ok) setLinks(await linksResp.json());
    if (badgesResp.ok) {
      const ub = await badgesResp.json();
      setBadges(ub.map((x: any) => x).filter(Boolean));
    }

    fetch("/api/profile-views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profile_user_id: profileData.user_id,
        device_type: /Mobile|Android/i.test(navigator.userAgent) ? "mobile" : "desktop",
        referrer: document.referrer || null,
      }),
    });

    setLoading(false);
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // Not found state
  if (notFound || !profile) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-foreground mb-2">404</h1>
          <p className="text-muted-foreground">Profiel niet gevonden.</p>
        </div>
      </div>
    );
  }

  // Profile found state
  return (
    <div 
      className="min-h-screen bg-background flex items-center justify-center p-4 relative"
      style={{
        backgroundColor: customization?.background_color || undefined,
        backgroundImage: customization?.background_url ? `url(http://localhost:3001${customization.background_url})` : undefined,
        backgroundSize: customization?.background_url ? 'cover' : 'auto',
        backgroundPosition: customization?.background_url ? 'center' : 'top',
        backgroundRepeat: customization?.background_url ? 'no-repeat' : 'repeat',
        backgroundAttachment: customization?.background_url ? 'fixed' : 'scroll',
        cursor: customization?.custom_cursor_url ? `url(http://localhost:3001${customization.custom_cursor_url}), auto` : 'auto'
      }}
    >
      {/* Background effects */}
      {customization?.background_effect && customization.background_effect !== 'none' && (
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {customization.background_effect === 'particles' && (
            <div className="particles-container">
              {[...Array(30)].map((_, i) => (
                <div
                  key={i}
                  className="absolute w-1 h-1 bg-primary rounded-full animate-pulse"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                    animationDelay: `${Math.random() * 5}s`,
                    animationDuration: `${3 + Math.random() * 4}s`,
                    boxShadow: '0 0 6px rgba(59, 130, 246, 0.6)',
                    filter: 'blur(0.5px)'
                  }}
                />
              ))}
            </div>
          )}
          {customization.background_effect === 'rain' && (
            <div className="rain-container">
              {[...Array(25)].map((_, i) => (
                <div
                  key={i}
                  className="absolute w-px h-6 bg-gradient-to-b from-blue-400/60 to-transparent animate-bounce"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                    animationDelay: `${Math.random() * 3}s`,
                    animationDuration: `${1.5 + Math.random() * 1}s`,
                    filter: 'blur(0.5px)'
                  }}
                />
              ))}
            </div>
          )}
          {customization.background_effect === 'snow' && (
            <div className="snow-container">
              {[...Array(35)].map((_, i) => (
                <div
                  key={i}
                  className="absolute w-2 h-2 bg-white rounded-full opacity-80"
                  style={{
                    left: `${Math.random() * 100}%`,
                    top: `${Math.random() * 100}%`,
                    animationDelay: `${Math.random() * 5}s`,
                    animationDuration: `${5 + Math.random() * 5}s`,
                    animation: `snowfall ${5 + Math.random() * 5}s linear infinite`,
                    boxShadow: '0 0 8px rgba(255, 255, 255, 0.8)',
                    filter: 'blur(0.3px)'
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Audio player */}
      {customization?.audio_url && (
        <audio
          src={`http://localhost:3001${customization.audio_url}`}
          autoPlay
          loop
          className="hidden"
        />
      )}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm relative z-10"
      >
        <div className="glass rounded-2xl p-8 text-center relative overflow-hidden bg-card/50 backdrop-blur-md border border-border/20">
          {/* Subtle glow effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent rounded-2xl opacity-30" />

          <div className="relative z-10">
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              className="w-32 h-32 rounded-full bg-gradient-to-br from-primary to-accent mx-auto mb-6 flex items-center justify-center text-3xl font-bold text-primary-foreground ring-4 ring-border/30 overflow-hidden shadow-2xl"
            >
              {profile.avatar_url ? (
                <img src={`http://localhost:3001${profile.avatar_url}`} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-primary/50 to-accent/50">
                  <span className="text-4xl font-bold">
                    {(profile.display_name || profile.username).charAt(0).toUpperCase()}
                  </span>
                </div>
              )}
            </motion.div>

            <h1
              className={`text-3xl font-bold mb-3 ${
                customization?.username_effect === "glow" ? "animate-glow enhanced-glow" :
                customization?.username_effect === "pulse" ? "animate-pulse" :
                customization?.username_effect === "rainbow" ? "rainbow-text" : ""
              }`}
              style={{
                color: customization?.text_color || "#ffffff",
                textShadow:
                  customization?.username_effect === "glow"
                    ? "0 0 20px rgba(59, 130, 246, 0.5), 0 0 40px rgba(59, 130, 246, 0.3)"
                    : "none",
              }}
            >
              {profile.display_name || profile.username}
            </h1>

            {profile.description && (
              <p className="text-sm text-muted-foreground mb-4 leading-relaxed">
                {profile.description}
              </p>
            )}

            {profile.location && (
              <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground mb-6">
                <MapPin className="w-4 h-4" />
                <span>{profile.location}</span>
              </div>
            )}

            {/* Badges */}
            {badges.length > 0 && (
              <div className="flex items-center justify-center gap-2 mb-6">
                {badges.map((badge) => (
                  <motion.div
                    key={badge.name}
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3, delay: 0.1 }}
                    className="px-3 py-1.5 text-xs rounded-full border shadow-md bg-background/80 backdrop-blur-sm"
                    style={{
                      backgroundColor: `${badge.color}20`,
                      borderColor: badge.color,
                      color: badge.color,
                    }}
                  >
                    <span className="text-lg">{badge.icon}</span>
                  </motion.div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Links */}
        {links.length > 0 && (
          <div className="space-y-2 mt-4 mb-4">
            {links.map((link, i) => (
              <motion.a
                key={link.id}
                href={link.url.startsWith("http") ? link.url : `https://${link.url}`}
                target="_blank"
                rel="noopener noreferrer"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.1 }}
                whileHover={{ scale: 1.02, x: 5 }}
                className="flex items-center gap-3 p-3 rounded-xl bg-muted/50 hover:bg-muted transition-all group cursor-pointer"
              >
                <span className="text-lg">{platformIcons[link.platform] || "🔗"}</span>
                <div className="flex-1 text-left">
                  <p className="text-sm font-medium text-foreground">{link.platform}</p>
                  <p className="text-[10px] text-muted-foreground truncate">{link.url}</p>
                </div>
                <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition-colors" />
              </motion.a>
            ))}
          </div>
        )}

        <p className="text-center text-[10px] text-muted-foreground mt-4">
          Powered by <span className="text-primary">biolinks</span>
        </p>
      </motion.div>
    </div>
  );
}