import * as Network from "expo-network";
import { useEffect, useState } from "react";

import { processSyncQueue } from "@/services/sync/SyncService";

export function useOfflineStatus() {
  const [isOnline, setIsOnline] = useState(true);

  useEffect(() => {
    let prevOnline = true;

    async function check() {
      const state = await Network.getNetworkStateAsync();
      const online =
        state.isConnected === true && state.isInternetReachable !== false;
      if (online !== prevOnline) {
        prevOnline = online;
        setIsOnline(online);
        if (online) void processSyncQueue();
      }
    }

    // P-9: Flush any queued items immediately on mount (transition check only fires on change)
    void processSyncQueue();
    void check();
    const interval = setInterval(() => void check(), 10_000);
    return () => clearInterval(interval);
  }, []);

  return { isOnline, isOffline: !isOnline };
}
