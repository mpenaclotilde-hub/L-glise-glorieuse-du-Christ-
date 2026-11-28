import { useEffect, useMemo, useState } from "react";
import { Capacitor } from "@capacitor/core";
import { Network } from "@capacitor/network";
import { NetworkStatusContext } from "./NetworkStatusContext.js";

export function NetworkStatusProvider({ children }) {
  const [status, setStatus] = useState({ isOnline: false, isReady: false });
  const isNativePlatform = Capacitor.isNativePlatform();

  useEffect(() => {
    let disposed = false;
    let receivedNetworkEvent = false;
    let receivedStatus = false;
    let networkListener;

    const updateStatus = (networkStatus) => {
      if (disposed) return;
      receivedNetworkEvent = true;
      receivedStatus = true;
      setStatus({ isOnline: networkStatus.connected, isReady: true });
    };
    const updateFromBrowser = () => {
      if (disposed || receivedNetworkEvent) return;
      receivedStatus = true;
      setStatus({ isOnline: navigator.onLine, isReady: true });
    };

    Network.getStatus()
      .then((networkStatus) => {
        if (!disposed && !receivedStatus) {
          receivedStatus = true;
          setStatus({ isOnline: networkStatus.connected, isReady: true });
        }
      })
      .catch((error) => {
        console.error("Impossible de vérifier l’état du réseau :", error);
        if (!disposed && !receivedStatus) updateFromBrowser();
      });

    Network.addListener("networkStatusChange", updateStatus)
      .then((listener) => {
        if (disposed) {
          listener.remove();
        } else {
          networkListener = listener;
        }
      })
      .catch((error) => {
        console.error("Impossible d’écouter les changements réseau :", error);
      });

    if (!isNativePlatform) {
      window.addEventListener("online", updateFromBrowser);
      window.addEventListener("offline", updateFromBrowser);
    }

    return () => {
      disposed = true;
      networkListener?.remove();
      if (!isNativePlatform) {
        window.removeEventListener("online", updateFromBrowser);
        window.removeEventListener("offline", updateFromBrowser);
      }
    };
  }, [isNativePlatform]);

  const value = useMemo(() => status, [status]);
  return (
    <NetworkStatusContext.Provider value={value}>
      {children}
    </NetworkStatusContext.Provider>
  );
}
