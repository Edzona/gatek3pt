"use client";

import useSWR from "swr";
import Link from "next/link";
import { UserPlus, Check, X } from "lucide-react";
import toast from "react-hot-toast";
import api, { fetcher, apiError } from "@/lib/api";
import { useRequireAuth } from "@/hooks/useRequireAuth";
import Avatar from "@/components/ui/Avatar";
import Button from "@/components/ui/Button";
import { PageLoader } from "@/components/ui/Spinner";
import type { FriendRequest, FriendSuggestion, User } from "@/lib/types";

interface Relationships {
  friends: string[];
  incoming: FriendRequest[];
  outgoing: FriendRequest[];
}

function person(value: FriendRequest["fromUser"]) {
  if (typeof value === "string") return { _id: value, name: "User", avatarUrl: undefined, location: undefined };
  return value;
}

export default function FriendsPage() {
  const { ready } = useRequireAuth();
  const { data: friends, mutate: mutateFriends } = useSWR<User[]>(ready ? "/friends" : null, fetcher);
  const { data: rel, mutate: mutateRel } = useSWR<Relationships>(
    ready ? "/friends/relationships" : null,
    fetcher
  );
  const { data: suggestions, mutate: mutateSug } = useSWR<FriendSuggestion[]>(
    ready ? "/friends/suggestions" : null,
    fetcher
  );

  const refresh = () => {
    mutateFriends();
    mutateRel();
    mutateSug();
  };

  if (!ready) return <PageLoader />;

  const sendRequest = async (toUserId: string) => {
    try {
      await api.post("/friends/request", { toUserId });
      toast.success("Request sent");
      refresh();
    } catch (err) {
      toast.error(apiError(err, "Could not send request"));
    }
  };

  const respond = async (id: string, action: "accept" | "decline") => {
    try {
      await api.post(`/friends/request/${id}/respond`, { action });
      toast.success(action === "accept" ? "Friend added" : "Declined");
      refresh();
    } catch (err) {
      toast.error(apiError(err, "Could not respond"));
    }
  };

  return (
    <div className="min-h-screen bg-surface-light">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <h1 className="text-4xl font-bold gradient-text">Friends</h1>

        {/* Incoming requests */}
        {!!rel?.incoming?.length && (
          <section>
            <h2 className="font-bold text-lg mb-3">Requests</h2>
            <div className="space-y-3">
              {rel.incoming.map((req) => {
                const p = person(req.fromUser);
                return (
                  <div key={req._id} className="bg-white rounded-2xl shadow-soft p-4 flex items-center gap-3">
                    <Avatar name={p.name} src={p.avatarUrl} />
                    <div className="flex-1">
                      <p className="font-semibold">{p.name}</p>
                      {p.location && <p className="text-sm text-gray-500">{p.location}</p>}
                    </div>
                    <button
                      onClick={() => respond(req._id, "accept")}
                      className="p-2 rounded-full bg-brand-500 text-white hover:bg-brand-600"
                      aria-label="Accept"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => respond(req._id, "decline")}
                      className="p-2 rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200"
                      aria-label="Decline"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Suggestions */}
        {!!suggestions?.length && (
          <section>
            <h2 className="font-bold text-lg mb-3">Suggested</h2>
            <div className="space-y-3">
              {suggestions.map((s) => (
                <div key={s._id} className="bg-white rounded-2xl shadow-soft p-4 flex items-center gap-3">
                  <Link href={`/users/${s._id}`}>
                    <Avatar name={s.name} src={s.avatarUrl} />
                  </Link>
                  <div className="flex-1">
                    <Link href={`/users/${s._id}`} className="font-semibold hover:underline">
                      {s.name}
                    </Link>
                    <p className="text-sm text-gray-500">
                      {s.mutualCount > 0 && `${s.mutualCount} mutual`}
                      {s.sharedLocation && (s.mutualCount > 0 ? " · " : "") + "Near you"}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => sendRequest(s._id)}>
                    <UserPlus className="w-4 h-4 mr-1" /> Add
                  </Button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Friends */}
        <section>
          <h2 className="font-bold text-lg mb-3">
            Your friends {friends ? `(${friends.length})` : ""}
          </h2>
          {friends && friends.length ? (
            <div className="space-y-3">
              {friends.map((f) => (
                <Link
                  key={f._id}
                  href={`/users/${f._id}`}
                  className="bg-white rounded-2xl shadow-soft p-4 flex items-center gap-3 hover:shadow-lifted transition-shadow"
                >
                  <Avatar name={f.name} src={f.avatarUrl} />
                  <div>
                    <p className="font-semibold">{f.name}</p>
                    {f.location && <p className="text-sm text-gray-500">{f.location}</p>}
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 py-4">No friends yet. Send some requests!</p>
          )}
        </section>
      </div>
    </div>
  );
}
