import Link from "next/link";
import { Compass, Trophy, Users, Star } from "lucide-react";

const features = [
  {
    icon: Compass,
    title: "Discover",
    desc: "Find clothing stores near you on an interactive map, powered by live place data.",
    color: "bg-stone-950 text-surface-light",
  },
  {
    icon: Star,
    title: "Review",
    desc: "Rate stores, upload photos, and share your favorite finds with the community.",
    color: "bg-brand-800 text-brand-100",
  },
  {
    icon: Trophy,
    title: "Rank",
    desc: "Build your personal store rankings through quick head-to-head comparisons.",
    color: "bg-accent-teal text-surface-light",
  },
  {
    icon: Users,
    title: "Connect",
    desc: "Follow friends, see their reviews in your feed, and discover what's trending.",
    color: "bg-accent-coral text-surface-light",
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen bg-surface-light">
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-24 pb-20 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-brand-300 bg-surface/70 text-stone-700 text-xs font-black uppercase tracking-[0.2em] mb-6">
            <Star className="w-4 h-4 fill-current" /> Archive map for fashion heads
          </div>
          <h1 className="text-5xl sm:text-7xl font-black tracking-[-0.07em] text-balance uppercase">
            Find the stores{" "}
            <span className="gradient-text">worth gatekeeping</span>
          </h1>
          <p className="mt-6 text-lg text-stone-600 max-w-2xl mx-auto text-balance">
            gatek3pt maps vintage shops, archive boutiques, streetwear spots, and hidden racks —
            ranked by people who care about the find.
          </p>
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link
              href="/register"
              className="px-8 py-4 rounded-full bg-stone-950 text-surface-light text-lg font-bold shadow-soft hover:bg-brand-900 hover:shadow-lifted transition-all"
            >
              Get started
            </Link>
            <Link
              href="/login"
              className="px-8 py-4 rounded-full bg-surface text-stone-950 border border-brand-300 text-lg font-bold hover:bg-brand-100 transition-all"
            >
              Sign in
            </Link>
          </div>
        </div>
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-brand-400/20 rounded-full blur-3xl -z-10" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-stone-950/10 rounded-full blur-3xl -z-10" />
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map(({ icon: Icon, title, desc, color }) => (
            <div key={title} className="bg-surface/90 border border-brand-200/70 rounded-2xl p-6 shadow-soft">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${color}`}
              >
                <Icon className="w-6 h-6" />
              </div>
              <h3 className="font-black text-lg mb-2 uppercase tracking-[-0.02em]">{title}</h3>
              <p className="text-sm text-stone-600">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
