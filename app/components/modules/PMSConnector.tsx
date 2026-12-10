"use client";

import { useEffect } from "react";
import { AlertTriangle } from "lucide-react";
import { ConnectScreen } from "./pms-connector/ConnectScreen";
import { PMSDashboard } from "./pms-connector/PMSDashboard";
import type { PMSCredentials } from "@/types";

interface Props {
  credentials: PMSCredentials | null;
  onChange: (credentials: PMSCredentials | null) => void;
}

export function PMSConnector({ credentials, onChange }: Props) {
  useEffect(() => {
    // Clear data written by the previous version, including on shared browsers.
    try {
      localStorage.removeItem("revfactor_pms_credentials");
      localStorage.removeItem("revfactor_pms_cache");
    } catch { /* Some browsers disable storage. */ }
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Beta warning banner */}
      <div className="flex items-start gap-3 bg-warning-bg border border-warning/30 text-warning text-sm p-4 rounded-[12px]">
        <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" />
        <div>
          <p className="font-medium">Beta Feature</p>
          <p className="text-warning mt-0.5">
            Your credentials stay in this tab while connected. The server uses them
            to request data from your PMS provider. Refreshing the page disconnects it.
          </p>
        </div>
      </div>

      {/* Conditional view */}
      {credentials ? (
        <PMSDashboard
          credentials={credentials}
          onDisconnect={() => onChange(null)}
        />
      ) : (
        <ConnectScreen onConnect={onChange} />
      )}
    </div>
  );
}
