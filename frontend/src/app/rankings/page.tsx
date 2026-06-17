"use client";

import { useState, useEffect, useCallback } from "react";
import useSWR from "swr";
import { Trophy, Swords, Medal, RotateCcw } from "lucide-react";
import toast from "react-hot-toast";
import api, { fetcher, apiError } from "@/lib/api";
import { formatPriceRange } from "@/lib/utils";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import Button from "@/components/ui/Button";
import { PageLoader } from "@/components/ui/Spinner";

interface RankStoreSummary {
  id: string;
  name: string;
  address?: string;
  category?: string;
  priceRange?: string;
  rating?: number;
}
interface RankEntry {
  rank: number;
  score: number;
  lastDelta?: number;
  comparisonsCount?: number;
  store: RankStoreSummary;
}
interface QueueCandidate {
  store: RankStoreSummary;
  reason?: string;
}
interface LeaderUser {
  userId: string;
  name: string;
  totalReviews: number;
  avgRating: string;
}

type Tab = "compare" | "mine" | "leaderboard";

export default function RankingsPage() {
  const { ready } = useRequireAuth();
  const [tab, setTab] = useState<Tab>("mine");

  const { data: listData, isLoading, mutate: mutateList } = useSWR<{ rankings: RankEntry[] }>(
    ready ? "/rankings/list" : null,
    fetcher
  );
  const { data: leaders } = useSWR<LeaderUser[]>(
    ready && tab === "leaderboard" ? "/rankings" : null,
    fetcher
  );

  const rankings = listData?.rankings || [];

  // ----- Compare state -----
  const [subject, setSubject] = useState<RankStoreSummary | null>(null);
  const [candidate, setCandidate] = useState<QueueCandidate | null>(null);
  const [busy, setBusy] = useState(false);

  const loadQueue = useCallback(async (subjectStore: RankStoreSummary) => {
    try {
      const { data } = await api.get(`/rankings/queue?storeId=${subjectStore.id}&limit=1`);
      const next = data.candidates?.[0] || null;
      setCandidate(next);
    } catch (err) {
      toast.error(apiError(err, "Could not load matchup"));
    }
  }, []);

  const startCompare = useCallback(() => {
    if (rankings.length < 2) {
      toast("Rank at least 2 stores (review them) to start comparing.", { icon: "💡" });
      return;
    }
    const subj = rankings[Math.floor(Math.random() * rankings.length)].store;
    setSubject(subj);
    loadQueue(subj);
  }, [rankings, loadQueue]);

  useEffect(() => {
    if (tab === "compare" && !subject && rankings.length >= 2) {
      startCompare();
    }
  }, [tab, subject, rankings.length, startCompare]);

  const vote = async (winnerId: string, loserId: string) => {
    setBusy(true);
    try {
      await api.post("/rankings/comparisons", { winnerStoreId: winnerId, loserStoreId: loserId });
      await mutateList();
      // next matchup with a fresh subject
      const subj = rankings[Math.floor(Math.random() * rankings.length)].store;
      setSubject(subj);
      await loadQueue(subj);
    } catch (err) {
      toast.error(apiError(err, "Could not record result"));
    } finally {
      setBusy(false);
    }
  };

  const reset = async () => {
    if (!confirm("Reset all your rankings? This cannot be undone.")) return;
    try {
      await api.post("/rankings/reset");
      await mutateList();
      setSubject(null);
      setCandidate(null);
      toast.success("Rankings reset");
    } catch (err) {
      toast.error(apiError(err, "Could not reset"));
    }
  };

  if (!ready) return <PageLoader />;

  const TabButton = ({ id, icon: Icon, label }: { id: Tab; icon: typeof Trophy; label: string }) => (
    <button
      onClick={() => setTab(id)}
      className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all ${
        tab === id ? "bg-brand-500 text-white shadow-lg" : "bg-white text-gray-700 hover:bg-gray-100"
      }`}
    >
      <Icon className="w-4 h-4" /> {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-surface-light">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <h1 className="text-4xl font-bold gradient-text mb-6">Rankings</h1>

        <div className="flex flex-wrap gap-2 mb-8">
          <TabButton id="mine" icon={Trophy} label="My Rankings" />
          <TabButton id="compare" icon={Swords} label="Compare" />
          <TabButton id="leaderboard" icon={Medal} label="Leaderboard" />
        </div>

        {tab === "mine" && (
          <>
            {isLoading ? (
              <PageLoader />
            ) : rankings.length ? (
              <div className="space-y-3">
                <div className="flex justify-end">
                  <Button variant="ghost" size="sm" onClick={reset} className="text-red-500">
                    <RotateCcw className="w-4 h-4 mr-1" /> Reset
                  </Button>
                </div>
                {rankings.map((r) => (
                  <div
                    key={r.store.id}
                    className="bg-white rounded-2xl shadow-soft p-4 flex items-center gap-4"
                  >
                    <span className="text-2xl font-extrabold text-brand-500 w-10 text-center">
                      {r.rank}
                    </span>
                    <div className="flex-1">
                      <h3 className="font-semibold">{r.store.name}</h3>
                      <p className="text-sm text-gray-500">
                        {r.store.category} · {formatPriceRange(r.store.priceRange)}
                      </p>
                    </div>
                    <span className="text-sm font-mono text-gray-700">{r.score}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 py-8 text-center">
                You haven&apos;t ranked any stores yet. Review stores to add them.
              </p>
            )}
          </>
        )}

        {tab === "compare" && (
          <div>
            {rankings.length < 2 ? (
              <p className="text-gray-500 py-8 text-center">
                Review at least 2 stores to start head-to-head comparisons.
              </p>
            ) : subject && candidate ? (
              <>
                <p className="text-center text-gray-600 mb-6">Which store do you prefer?</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[subject, candidate.store].map((s) => (
                    <button
                      key={s.id}
                      disabled={busy}
                      onClick={() =>
                        vote(s.id, s.id === subject.id ? candidate.store.id : subject.id)
                      }
                      className="bg-white rounded-3xl shadow-soft p-6 text-left hover:shadow-lifted hover:ring-2 hover:ring-brand-400 transition-all disabled:opacity-50"
                    >
                      <h3 className="font-bold text-lg mb-1">{s.name}</h3>
                      <p className="text-sm text-gray-500 mb-3">{s.address}</p>
                      <div className="flex gap-2 flex-wrap">
                        {s.category && (
                          <span className="px-2 py-1 bg-gray-100 rounded-lg text-xs">
                            {s.category}
                          </span>
                        )}
                        <span className="px-2 py-1 bg-gray-100 rounded-lg text-xs">
                          {formatPriceRange(s.priceRange)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="text-center mt-6">
                  <Button variant="ghost" size="sm" onClick={startCompare}>
                    Skip / new matchup
                  </Button>
                </div>
              </>
            ) : (
              <PageLoader />
            )}
          </div>
        )}

        {tab === "leaderboard" && (
          <div className="space-y-3">
            {(leaders || []).map((u, i) => (
              <div
                key={u.userId}
                className="bg-white rounded-2xl shadow-soft p-4 flex items-center gap-4"
              >
                <span className="text-2xl font-extrabold text-brand-500 w-10 text-center">
                  {i + 1}
                </span>
                <div className="flex-1">
                  <h3 className="font-semibold">{u.name}</h3>
                  <p className="text-sm text-gray-500">
                    {u.totalReviews} reviews · avg {u.avgRating}★
                  </p>
                </div>
              </div>
            ))}
            {leaders && !leaders.length && (
              <p className="text-gray-500 py-8 text-center">No leaderboard data yet.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
