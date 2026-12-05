import { useEffect, useRef, useState } from "react";
import * as signalR from "@microsoft/signalr";
import { API_BASE_URL, TOKEN_KEY } from "../api/client";

export const HUB_URL = `${API_BASE_URL}/hubs/project`;

export default function useProjectHub(projectId, handlers) {
  const [connected, setConnected] = useState(false);
  const connectionRef = useRef(null);
  const numericIdRef = useRef(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!projectId) return;

    let isMounted = true;
    const numericId = Number(projectId);
    numericIdRef.current = numericId;

    const connection = new signalR.HubConnectionBuilder()
      .withUrl(HUB_URL, {
        accessTokenFactory: () => localStorage.getItem(TOKEN_KEY) || "",
      })
      .withAutomaticReconnect()
      .build();

    connectionRef.current = connection;

    const registerListeners = () => {
      connection.off("UserJoined");
      connection.on("UserJoined", (message) => {
        handlersRef.current?.onUserJoined?.(message);
      });

      connection.off("ReceiveMessage");
      connection.on("ReceiveMessage", (payload) => {
        handlersRef.current?.onReceiveMessage?.(payload);
      });

      connection.off("TaskCreated");
      connection.on("TaskCreated", (payload) => {
        handlersRef.current?.onTaskCreated?.(payload);
      });

      connection.off("TaskUpdated");
      connection.on("TaskUpdated", (payload) => {
        handlersRef.current?.onTaskUpdated?.(payload);
      });

      connection.off("TaskDeleted");
      connection.on("TaskDeleted", (payload) => {
        handlersRef.current?.onTaskDeleted?.(payload);
      });
    };

    registerListeners();

    connection.onreconnecting(() => {
      if (isMounted) setConnected(false);
    });

    connection.onreconnected(async () => {
      if (!isMounted) return;
      setConnected(true);
      try {
        await connection.invoke("JoinProjectRoom", numericId);
      } catch (err) {
        console.error("Failed to rejoin project room:", err);
      }
    });

    connection.onclose(() => {
      if (isMounted) setConnected(false);
    });

    const startConnection = async () => {
      try {
        await connection.start();
        if (!isMounted) {
          await connection.stop();
          return;
        }
        setConnected(true);
        await connection.invoke("JoinProjectRoom", numericId);
      } catch (err) {
        if (isMounted) {
          setConnected(false);
          console.error("SignalR connection error:", err);
        }
      }
    };

    startConnection();

    // Inside useEffect cleanup in src/hooks/useProjectHub.js:
    return () => {
      isMounted = false;
      setConnected(false);
      connectionRef.current = null;

      if (connection.state === signalR.HubConnectionState.Connected) {
        connection
          .invoke("LeaveProjectRoom", numericId)
          .catch(() => {})
          .finally(() => connection.stop().catch(() => {}));
      }
      // If state is 'Connecting', startConnection() checks `if (!isMounted)` right after await connection.start() and stops it cleanly without aborting negotiation!
    };
  }, [projectId]);

  function sendMessage(message) {
    const connection = connectionRef.current;
    if (
      !connection ||
      connection.state !== signalR.HubConnectionState.Connected
    ) {
      return Promise.reject(new Error("Not connected."));
    }
    return connection.invoke(
      "SendMessageToProject",
      numericIdRef.current,
      message,
    );
  }

  return { connected, sendMessage };
}
