"use client";

import { useEffect, useState } from "react";
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import api from "@/lib/api";

type Status = "checking" | "online" | "offline";

export default function BackendStatus() {
  const [status, setStatus] = useState<Status>("checking");
  const [showBanner, setShowBanner] = useState(true);

  useEffect(() => {
    const checkHealth = async () => {
      try {
        const { data } = await api.get("/health", { timeout: 5000 });
        if (data?.status === "ok") {
          setStatus("online");
          setTimeout(() => setShowBanner(false), 2000);
        } else {
          setStatus("offline");
        }
      } catch {
        setStatus("offline");
      }
    };

    checkHealth();
    const interval = setInterval(checkHealth, 30000);
    return () => clearInterval(interval);
  }, []);

  if (!showBanner) return null;

  return (
    <div
      className={`px-4 py-2 text-sm font-medium text-center transition-colors ${
        status === "checking"
          ? "bg-yellow-100 text-yellow-800"
          : status === "online"
          ? "bg-green-100 text-green-800"
          : "bg-red-100 text-red-800"
      }`}
    >
      <div className="flex items-center justify-center gap-2">
        {status === "checking" && <Loader2 className="w-4 h-4 animate-spin" />}
        {status === "online" && <CheckCircle className="w-4 h-4" />}
        {status === "offline" && <AlertCircle className="w-4 h-4" />}
        {status === "checking" && "Checking backend connection on port 4000..."}
        {status === "online" && "Backend connected (port 4000)"}
        {status === "offline" && (
          <>
            Backend unavailable on port 4000. Please start the server:
            <code className="ml-2 px-2 py-0.5 bg-black/10 rounded">
              cd backend && npm run dev
            </code>
          </>
        )}
      </div>
    </div>
  );
}
