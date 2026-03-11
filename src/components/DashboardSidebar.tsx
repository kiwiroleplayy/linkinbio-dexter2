import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import {
  User, BarChart3, Shield, Settings, Palette, Link2, Crown, Image, LayoutGrid,
  HelpCircle, ExternalLink, Share2, MoreHorizontal, LogOut, Home, MessageSquare
} from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";

const navItems = [
  { label: "Account", icon: User, path: "/dashboard", hasSubmenu: true, submenu: [
    { label: "Overview", path: "/dashboard" },
    { label: "Analytics", path: "/dashboard/analytics" },
    { label: "Badges", path: "/dashboard/badges" },
    { label: "Settings", path: "/dashboard/settings" },
  ]},
  { label: "Customize", icon: Palette, path: "/dashboard/customize" },
  { label: "Links", icon: Link2, path: "/dashboard/links" },
  { label: "Premium", icon: Crown, path: "/dashboard/premium" },
  { label: "Image Host", icon: Image, path: "/dashboard/image-host" },
  { label: "Templates", icon: LayoutGrid, path: "/dashboard/templates" },
];

export default function DashboardSidebar() {
  const { user, profile, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [accountOpen, setAccountOpen] = useState(
    location.pathname === "/dashboard" ||
    location.pathname.startsWith("/dashboard/analytics") ||
    location.pathname.startsWith("/dashboard/badges") ||
    location.pathname.startsWith("/dashboard/settings")
  );
  const [quickMenu, setQuickMenu] = useState(false);

  const isActive = (path: string) => location.pathname === path;
  const isAccountActive = location.pathname === "/dashboard" ||
    location.pathname.startsWith("/dashboard/analytics") ||
    location.pathname.startsWith("/dashboard/badges") ||
    location.pathname.startsWith("/dashboard/settings");

  const handleLogout = async () => {
    await logout();
    navigate("/");
  };

  return (
    <aside className="w-52 min-h-screen bg-sidebar border-r border-sidebar-border flex flex-col fixed left-0 top-0 z-30">
      <div className="p-4 flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary to-accent flex items-center justify-center">
          <span className="text-xs font-bold text-primary-foreground">B</span>
        </div>
        <span className="font-bold text-foreground text-lg">biolinks</span>
      </div>

      <nav className="flex-1 px-2 py-2 space-y-0.5 overflow-y-auto">
        {navItems.map((item) => {
          if (item.hasSubmenu) {
            return (
              <div key={item.label}>
                <button
                  onClick={() => setAccountOpen(!accountOpen)}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-200 ${
                    isAccountActive ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent/50"
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  <span>{item.label}</span>
                  <motion.span animate={{ rotate: accountOpen ? 180 : 0 }} className="ml-auto text-xs">▾</motion.span>
                </button>
                {accountOpen && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} className="ml-7 mt-1 space-y-0.5">
                    {item.submenu!.map((sub) => (
                      <NavLink key={sub.path} to={sub.path} end={sub.path === "/dashboard"}
                        className={({ isActive: active }) => `block px-3 py-1.5 rounded-md text-xs transition-all ${active ? "text-foreground font-medium" : "text-sidebar-foreground hover:text-foreground"}`}>
                        {sub.label}
                      </NavLink>
                    ))}
                  </motion.div>
                )}
              </div>
            );
          }
          return (
            <NavLink key={item.path} to={item.path}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-all duration-200 ${
                isActive(item.path) ? "bg-sidebar-accent text-sidebar-accent-foreground" : "text-sidebar-foreground hover:bg-sidebar-accent/50"
              }`}>
              <item.icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 space-y-2 border-t border-sidebar-border">
        <div className="text-xs text-muted-foreground px-2">Have a question or need support?</div>
        <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-primary/10 text-primary text-xs hover:bg-primary/20 transition-colors">
          <HelpCircle className="w-3.5 h-3.5" /> Help Center
        </button>
        <div className="text-xs text-muted-foreground px-2">Check out your page</div>
        <NavLink to={`/${profile?.username || user?.email?.split('@')[0]}`}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-sidebar-accent text-xs text-sidebar-foreground hover:bg-sidebar-accent/80 transition-colors">
          <ExternalLink className="w-3.5 h-3.5" /> My Page
        </NavLink>
        <button className="w-full flex items-center gap-2 px-3 py-2 rounded-lg bg-accent/10 text-accent text-xs hover:bg-accent/20 transition-colors">
          <Share2 className="w-3.5 h-3.5" /> Share Your Profile
        </button>

        <div className="flex items-center gap-2 px-2 py-2 relative">
          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-medium text-muted-foreground overflow-hidden">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt="" className="w-full h-full object-cover" />
            ) : (
              profile?.username?.charAt(0).toUpperCase() || "?"
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-foreground truncate">{profile?.username || user?.email?.split('@')[0] || "Loading..."}</p>
            <p className="text-[10px] text-muted-foreground">{user?.id || "Loading..."}</p>
          </div>
          <button onClick={() => setQuickMenu(!quickMenu)} className="text-muted-foreground hover:text-foreground transition-colors">
            <MoreHorizontal className="w-4 h-4" />
          </button>

          {quickMenu && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
              className="absolute bottom-full left-0 mb-2 w-52 glass rounded-xl p-3 space-y-1 shadow-xl z-50">
              <div className="text-sm font-semibold text-foreground mb-1">Quick Menu</div>
              <NavLink to="/" className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-foreground hover:bg-muted transition-colors">
                <Home className="w-3.5 h-3.5" /> Home
              </NavLink>
              <button onClick={handleLogout}
                className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-xs text-destructive hover:bg-destructive/10 transition-colors">
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </motion.div>
          )}
        </div>
      </div>
    </aside>
  );
}
