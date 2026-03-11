import { useState } from "react";
import { motion } from "framer-motion";
import { Search, Star, Eye, TrendingUp, Link2, Plus } from "lucide-react";

const templates = [
  { id: 1, name: "free cool dark bio", author: "@ciark", uses: 115103, trending: 11454, tags: ["free", "bio", "dark"], starred: true },
  { id: 2, name: "Your name, non premi...", author: "@ak213", uses: 95734, trending: 8367, tags: ["anime", "nonpremium", "yourname"] },
  { id: 3, name: "svart", author: "@yvarz", uses: 88753, trending: 9388, tags: ["#black", "#slk"] },
  { id: 4, name: "Best 4K bio v2", author: "@ciark", uses: 71903, trending: 8487, tags: ["free", "Ror#1dto", "dark", "stock"] },
  { id: 5, name: "cool", author: "@wlocs", uses: 48235, trending: 6181, tags: ["cool", "car1"] },
  { id: 6, name: "Bmw", author: "@szomcow", uses: 44081, trending: 5036, tags: ["bmw", "car"] },
  { id: 7, name: "City Night Free", author: "@fxc", uses: 38669, trending: 4762, tags: ["city", "aesthetic", "black", "night"] },
  { id: 8, name: "Free Templates 2 by314 fr", author: "@4d8ia", uses: 37265, trending: 2766, tags: ["francais", "fr", "free"] },
  { id: 9, name: "Toji 4K Background", author: "@maitre_sunny", uses: 34879, trending: 5034, tags: ["4kQuality", "Toji"] },
];

export default function Templates() {
  const [tab, setTab] = useState("library");
  const [searchQuery, setSearchQuery] = useState("");

  const tabs = [
    { id: "library", label: "Template Library" },
    { id: "favorites", label: "Favorite Templates" },
    { id: "recent", label: "Last Used Templates" },
    { id: "uploads", label: "My Uploads" },
  ];

  return (
    <div className="space-y-6 max-w-7xl">
      <div className="bg-gradient-to-r from-premium/20 to-primary/10 rounded-xl p-4 border border-premium/20">
        <h1 className="text-lg font-bold text-foreground">🎯 Discover the perfect biolinks Template for your Profile</h1>
        <p className="text-sm text-muted-foreground">Browse community-created templates, or design your own to share with the biolinks community.</p>
      </div>

      {/* Tabs & Actions */}
      <div className="flex items-center justify-between">
        <div className="flex gap-4">
          {tabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`text-sm pb-1 transition-colors ${tab === t.id ? "text-foreground border-b-2 border-primary font-medium" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm hover:bg-primary/90 transition-colors">
          <Plus className="w-4 h-4" /> Create Template
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Explore community-created templates"
          className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-input border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
        />
      </div>

      {/* Template Grid */}
      <div className="grid grid-cols-4 gap-4">
        {templates.map((t, i) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.03 }}
            className="glass rounded-xl overflow-hidden group hover:border-primary/30 transition-all"
          >
            {/* Preview */}
            <div className="h-32 bg-gradient-to-br from-muted to-background relative">
              <button className="absolute top-2 right-2 text-warning hover:text-warning/80">
                <Star className={`w-4 h-4 ${t.starred ? "fill-current" : ""}`} />
              </button>
            </div>

            {/* Info */}
            <div className="p-3">
              <div className="flex items-center gap-2 mb-1">
                <div className="w-5 h-5 rounded-full bg-muted" />
                <div>
                  <p className="text-xs font-medium text-foreground truncate">{t.name}</p>
                  <p className="text-[10px] text-muted-foreground">{t.author}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 text-[10px] text-muted-foreground mb-2">
                <span className="flex items-center gap-0.5 text-success"><Eye className="w-3 h-3" /> {t.uses.toLocaleString()} uses</span>
                <span className="flex items-center gap-0.5"><TrendingUp className="w-3 h-3" /> Trending ⚡ {t.trending.toLocaleString()}</span>
              </div>
              <div className="flex flex-wrap gap-1 mb-3">
                {t.tags.map((tag) => (
                  <span key={tag} className="px-1.5 py-0.5 text-[9px] rounded bg-muted text-muted-foreground">{tag}</span>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button className="flex-1 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs hover:bg-primary/90 transition-colors">
                  Use Template
                </button>
                <button className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground"><Link2 className="w-3.5 h-3.5" /></button>
                <button className="p-1.5 rounded-lg hover:bg-muted transition-colors text-muted-foreground"><Eye className="w-3.5 h-3.5" /></button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Load More */}
      <div className="text-center">
        <button className="px-6 py-2 rounded-lg bg-muted text-foreground text-sm hover:bg-muted/80 transition-colors">
          🔄 Load More
        </button>
      </div>
    </div>
  );
}
