import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import { useSocket } from "./SocketContext";

type CallState = "idle" | "calling" | "active";

export interface ActiveCall {
  peerSocketId: string;
  peerName: string;
  startedAt: number;
  direction: "outgoing" | "incoming";
}

interface CallContextType {
  callState: CallState;
  activeCall: ActiveCall | null;
  initiateCall: (targetSocketId: string, targetName: string) => void;
  acceptIncomingCall: () => void;
  rejectIncomingCall: () => void;
  hangUp: () => void;
}

const CallContext = createContext<CallContextType | null>(null);

export function CallProvider({ children }: { children: React.ReactNode }) {
  const [callState, setCallState] = useState<CallState>("idle");
  const [activeCall, setActiveCall] = useState<ActiveCall | null>(null);

  const {
    callDevice,
    acceptCall,
    rejectCall,
    endCall,
    incomingCall,
    clearIncomingCall,
    onCallAccepted,
    onCallRejected,
    onCallEnded,
    deviceName,
  } = useSocket();

  const isNavigatingRef = useRef(false);

  useEffect(() => {
    onCallAccepted(({ answererSocketId, answererName }) => {
      setCallState("active");
      setActiveCall((prev) =>
        prev
          ? { ...prev, peerName: answererName, startedAt: Date.now() }
          : {
              peerSocketId: answererSocketId,
              peerName: answererName,
              startedAt: Date.now(),
              direction: "outgoing",
            }
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    });

    onCallRejected(() => {
      setCallState("idle");
      setActiveCall(null);
      isNavigatingRef.current = false;
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      if (router.canGoBack()) router.back();
    });

    onCallEnded(() => {
      setCallState("idle");
      setActiveCall(null);
      isNavigatingRef.current = false;
      if (router.canGoBack()) router.back();
    });
  }, [onCallAccepted, onCallRejected, onCallEnded]);

  const initiateCall = useCallback(
    (targetSocketId: string, targetName: string) => {
      if (callState !== "idle") return;
      setCallState("calling");
      setActiveCall({
        peerSocketId: targetSocketId,
        peerName: targetName,
        startedAt: Date.now(),
        direction: "outgoing",
      });
      callDevice(targetSocketId);
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      if (!isNavigatingRef.current) {
        isNavigatingRef.current = true;
        router.push("/call");
      }
    },
    [callState, callDevice]
  );

  const acceptIncomingCall = useCallback(() => {
    if (!incomingCall) return;
    const { callerSocketId, callerName } = incomingCall;
    acceptCall(callerSocketId);
    setCallState("active");
    setActiveCall({
      peerSocketId: callerSocketId,
      peerName: callerName,
      startedAt: Date.now(),
      direction: "incoming",
    });
    clearIncomingCall();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    if (!isNavigatingRef.current) {
      isNavigatingRef.current = true;
      router.push("/call");
    }
  }, [incomingCall, acceptCall, clearIncomingCall]);

  const rejectIncomingCall = useCallback(() => {
    if (!incomingCall) return;
    rejectCall(incomingCall.callerSocketId);
    clearIncomingCall();
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
  }, [incomingCall, rejectCall, clearIncomingCall]);

  const hangUp = useCallback(() => {
    if (activeCall) {
      endCall(activeCall.peerSocketId);
    }
    setCallState("idle");
    setActiveCall(null);
    isNavigatingRef.current = false;
    if (router.canGoBack()) router.back();
  }, [activeCall, endCall]);

  return (
    <CallContext.Provider
      value={{
        callState,
        activeCall,
        initiateCall,
        acceptIncomingCall,
        rejectIncomingCall,
        hangUp,
      }}
    >
      {children}
    </CallContext.Provider>
  );
}

export function useCall() {
  const ctx = useContext(CallContext);
  if (!ctx) throw new Error("useCall must be used inside CallProvider");
  return ctx;
}
