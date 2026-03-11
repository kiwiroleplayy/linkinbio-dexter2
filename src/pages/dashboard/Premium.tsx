import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Crown, X, Sparkles, Palette, BarChart3, Image, Shield } from "lucide-react";

export default function Premium() {
  const [open, setOpen] = useState(true);

  const features = [
    { icon: Sparkles, title: "More Badges", desc: "Unlock exclusive premium badges for your profile" },
    { icon: Palette, title: "Animated Backgrounds", desc: "Use animated and video backgrounds" },
    { icon: Shield, title: "Profile Effects", desc: "Rainbow, glow, pulse effects on your username" },
    { icon: Image, title: "Priority Image Hosting", desc: "Higher upload limits and faster CDN" },
    { icon: BarChart3, title: "Advanced Analytics", desc: "Detailed visitor insights, geo data, referrers" },
  ];

  return (
    <div className="flex items-center justify-center min-h-[70vh]">
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="w-full max-w-lg glass rounded-2xl p-6 relative"
          >
            <button onClick={() => setOpen(false)} className="absolute top-4 right-4 text-muted-foreground hover:text-foreground">
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-premium to-primary flex items-center justify-center mx-auto mb-4 glow-accent">
                <Crown className="w-7 h-7 text-premium-foreground" />
              </div>
              <h2 className="text-2xl font-bold text-foreground">Upgrade to Premium</h2>
              <p className="text-sm text-muted-foreground mt-1">Unlock the full biolinks experience</p>
            </div>

            <div className="space-y-3 mb-6">
              {features.map((f, i) => (
                <motion.div
                  key={f.title}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  className="flex items-center gap-3 p-3 rounded-xl bg-muted/50"
                >
                  <div className="w-8 h-8 rounded-lg bg-premium/10 flex items-center justify-center">
                    <f.icon className="w-4 h-4 text-premium" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-foreground">{f.title}</p>
                    <p className="text-[10px] text-muted-foreground">{f.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <div className="text-center mb-4">
              <span className="text-3xl font-bold text-foreground">$4.99</span>
              <span className="text-muted-foreground text-sm">/month</span>
            </div>

            <button className="w-full py-3 rounded-xl bg-gradient-to-r from-premium to-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity glow-accent">
              Purchase Premium
            </button>
          </motion.div>
        )}
      </AnimatePresence>
      {!open && (
        <button onClick={() => setOpen(true)} className="px-6 py-3 rounded-xl bg-premium text-premium-foreground font-medium hover:bg-premium/90 transition-colors">
          <Crown className="w-4 h-4 inline mr-2" /> View Premium
        </button>
      )}
    </div>
  );
}
