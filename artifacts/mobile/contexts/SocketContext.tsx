import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { io, Socket } from "socket.io-client";
import { Platform } from "react-native";

export interface Device {
  id: string;
  name: string;
  socketId: string;
  connectedAt: number;
}

export interface IncomingCall {
  callerSocketId: string;
  callerName: string;
}

interface SocketContextType {
  deviceName: string;
  setDeviceName: (name: string) => Promise<void>;
  nearbyDevices: Device[];
  mySocketId: string | null;
  isConnected: boolean;
  callDevice: (targetSocketId: string) => void;
  acceptCall: (callerSocketId: string) => void;
  rejectCall: (callerSocketId: string) => void;
  endCall: (targetSocketId: string) => void;
  incomingCall: IncomingCall | null;
  clearIncomingCall: () => void;
  onCallAccepted: (cb: (data: CallAcceptedData) => void) => void;
  onCallRejected: (cb: () => void) => void;
  onCallEnded: (cb: () => void) => void;
}

interface CallAcceptedData {
  answererSocketId: string;
  answererName: string;
}

const SocketContext = createContext<SocketContextType | null>(null);

const DEVICE_NAME_KEY = "@lancalling/device_name";
const DEVICE_ID_KEY = "@lancalling/device_id";

function generateDeviceId(): string {
  return Date.now().toString() + Math.random().toString(36).substring(2, 9);
}

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [deviceName, setDeviceNameState] = useState<string>("");
  const [nearbyDevices, setNearbyDevices] = useState<Device[]>([]);
  const [mySocketId, setMySocketId] = useState<string | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);

  const socketRef = useRef<Socket | null>(null);
  const deviceIdRef = useRef<string>("");
  const callAcceptedCbRef = useRef<((data: CallAcceptedData) => void) | null>(null);
  const callRejectedCbRef = useRef<(() => void) | null>(null);
  const callEndedCbRef = useRef<(() => void) | null>(null);

  function connectSocket(name: string, deviceId: string) {
    if (socketRef.current?.connected) {
      socketRef.current.emit("register", { name, deviceId });
      return;
    }

    socketRef.current?.disconnect();

    let url: string;
    if (Platform.OS === "web" && typeof window !== "undefined") {
      url = window.location.origin;
    } else {
      const domain = process.env.EXPO_PUBLIC_DOMAIN ?? "localhost";
      url = `https://${domain}`;
    }

    const socket = io(url, {
      path: "/api/socket.io",
      transports: ["websocket", "polling"],
      reconnection: true,
      reconnectionDelay: 2000,
      reconnectionAttempts: Infinity,
    });

    socket.on("connect", () => {
      setIsConnected(true);
      setMySocketId(socket.id ?? null);
      socket.emit("register", { name, deviceId });
    });

    socket.on("disconnect", () => {
      setIsConnected(false);
      setMySocketId(null);
    });

    socket.on("devices_updated", ({ devices }: { devices: Device[] }) => {
      setNearbyDevices((prev) => {
        const id = socket.id;
        const filtered = devices.filter((d) => d.socketId !== id);
        return filtered;
      });
    });

    socket.on("incoming_call", (data: IncomingCall) => {
      setIncomingCall(data);
    });

    socket.on("call_accepted", (data: CallAcceptedData) => {
      callAcceptedCbRef.current?.(data);
    });

    socket.on("call_rejected", () => {
      callRejectedCbRef.current?.();
    });

    socket.on("call_ended", () => {
      callEndedCbRef.current?.();
    });

    socketRef.current = socket;
  }

  useEffect(() => {
    let mounted = true;

    async function init() {
      let storedId = await AsyncStorage.getItem(DEVICE_ID_KEY);
      if (!storedId) {
        storedId = generateDeviceId();
        await AsyncStorage.setItem(DEVICE_ID_KEY, storedId);
      }
      deviceIdRef.current = storedId;

      const storedName = await AsyncStorage.getItem(DEVICE_NAME_KEY);
      if (storedName && mounted) {
        setDeviceNameState(storedName);
        connectSocket(storedName, storedId);
      }
    }

    init();

    return () => {
      mounted = false;
      socketRef.current?.disconnect();
    };
  }, []);

  const setDeviceName = useCallback(async (name: string) => {
    await AsyncStorage.setItem(DEVICE_NAME_KEY, name);
    setDeviceNameState(name);

    let deviceId = deviceIdRef.current;
    if (!deviceId) {
      deviceId = generateDeviceId();
      deviceIdRef.current = deviceId;
      await AsyncStorage.setItem(DEVICE_ID_KEY, deviceId);
    }

    connectSocket(name, deviceId);
  }, []);

  const callDevice = useCallback((targetSocketId: string) => {
    socketRef.current?.emit("call_offer", { targetSocketId });
  }, []);

  const acceptCall = useCallback((callerSocketId: string) => {
    socketRef.current?.emit("call_accept", { callerSocketId });
    setIncomingCall(null);
  }, []);

  const rejectCall = useCallback((callerSocketId: string) => {
    socketRef.current?.emit("call_reject", { callerSocketId });
    setIncomingCall(null);
  }, []);

  const endCall = useCallback((targetSocketId: string) => {
    socketRef.current?.emit("call_end", { targetSocketId });
  }, []);

  const clearIncomingCall = useCallback(() => setIncomingCall(null), []);

  const onCallAccepted = useCallback((cb: (data: CallAcceptedData) => void) => {
    callAcceptedCbRef.current = cb;
  }, []);

  const onCallRejected = useCallback((cb: () => void) => {
    callRejectedCbRef.current = cb;
  }, []);

  const onCallEnded = useCallback((cb: () => void) => {
    callEndedCbRef.current = cb;
  }, []);

  return (
    <SocketContext.Provider
      value={{
        deviceName,
        setDeviceName,
        nearbyDevices,
        mySocketId,
        isConnected,
        callDevice,
        acceptCall,
        rejectCall,
        endCall,
        incomingCall,
        clearIncomingCall,
        onCallAccepted,
        onCallRejected,
        onCallEnded,
      }}
    >
      {children}
    </SocketContext.Provider>
  );
}

export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used inside SocketProvider");
  return ctx;
}
