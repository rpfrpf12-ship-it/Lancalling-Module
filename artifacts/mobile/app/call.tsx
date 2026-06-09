import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useCall } from "@/contexts/CallContext";

export default function CallScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { callState, activeCall, hangUp } = useCall();

  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulse2Anim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.35,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    );
    const loop2 = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse2Anim, {
          toValue: 1.6,
          duration: 1400,
          useNativeDriver: true,
        }),
        Animated.timing(pulse2Anim, {
          toValue: 1,
          duration: 1400,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    loop2.start();
    return () => {
      loop.stop();
      loop2.stop();
    };
  }, [pulseAnim, pulse2Anim]);

  useEffect(() => {
    if (callState !== "active") return;
    const interval = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(interval);
  }, [callState]);

  function formatDuration(secs: number) {
    const m = Math.floor(secs / 60)
      .toString()
      .padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
  }

  function toggleMute() {
    setIsMuted((v) => !v);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function toggleSpeaker() {
    setIsSpeaker((v) => !v);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  }

  function handleHangUp() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    hangUp();
  }

  const peerName = activeCall?.peerName ?? "Unknown";
  const initials = peerName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: "#060b16", paddingTop: topPad, paddingBottom: bottomPad },
      ]}
    >
      <View style={styles.topBar}>
        <View style={styles.encryptedBadge}>
          <Feather name="lock" size={11} color={colors.primary} />
          <Text
            style={[
              styles.encryptedText,
              { color: colors.primary, fontFamily: "Inter_500Medium" },
            ]}
          >
            Encrypted · Local network
          </Text>
        </View>
      </View>

      <View style={styles.centerSection}>
        <View style={styles.avatarContainer}>
          <Animated.View
            style={[
              styles.pulseMd,
              {
                backgroundColor: colors.primary + "10",
                transform: [{ scale: pulse2Anim }],
              },
            ]}
          />
          <Animated.View
            style={[
              styles.pulseSm,
              {
                backgroundColor: colors.primary + "18",
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />
          <View
            style={[
              styles.avatar,
              { backgroundColor: colors.primary + "25" },
            ]}
          >
            <Text
              style={[
                styles.avatarText,
                { color: colors.primary, fontFamily: "Inter_700Bold" },
              ]}
            >
              {initials}
            </Text>
          </View>
        </View>

        <Text
          style={[
            styles.peerName,
            { color: "#f0f4ff", fontFamily: "Inter_700Bold" },
          ]}
        >
          {peerName}
        </Text>

        <Text
          style={[
            styles.callStatus,
            { color: "#7a8ba0", fontFamily: "Inter_400Regular" },
          ]}
        >
          {callState === "calling"
            ? "Calling…"
            : callState === "active"
            ? formatDuration(elapsed)
            : "Connecting…"}
        </Text>
      </View>

      <View style={[styles.controls, { marginBottom: bottomPad + 8 }]}>
        <View style={styles.secondaryControls}>
          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: isMuted
                  ? colors.primary + "30"
                  : "rgba(255,255,255,0.08)",
              },
            ]}
            onPress={toggleMute}
            activeOpacity={0.75}
          >
            <Feather
              name={isMuted ? "mic-off" : "mic"}
              size={22}
              color={isMuted ? colors.primary : "#f0f4ff"}
            />
            <Text
              style={[
                styles.btnLabel,
                {
                  color: isMuted ? colors.primary : "#7a8ba0",
                  fontFamily: "Inter_400Regular",
                },
              ]}
            >
              {isMuted ? "Unmute" : "Mute"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.secondaryBtn,
              {
                backgroundColor: isSpeaker
                  ? colors.primary + "30"
                  : "rgba(255,255,255,0.08)",
              },
            ]}
            onPress={toggleSpeaker}
            activeOpacity={0.75}
          >
            <Feather
              name={isSpeaker ? "volume-2" : "volume-1"}
              size={22}
              color={isSpeaker ? colors.primary : "#f0f4ff"}
            />
            <Text
              style={[
                styles.btnLabel,
                {
                  color: isSpeaker ? colors.primary : "#7a8ba0",
                  fontFamily: "Inter_400Regular",
                },
              ]}
            >
              Speaker
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.hangupBtn}
          onPress={handleHangUp}
          activeOpacity={0.8}
        >
          <Feather name="phone-off" size={30} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
  },
  topBar: {
    width: "100%",
    alignItems: "center",
    paddingTop: 16,
    paddingBottom: 8,
  },
  encryptedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(0,212,170,0.10)",
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 20,
  },
  encryptedText: { fontSize: 12, letterSpacing: 0.3 },
  centerSection: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  avatarContainer: {
    width: 160,
    height: 160,
    alignItems: "center",
    justifyContent: "center",
  },
  pulseMd: {
    position: "absolute",
    width: 160,
    height: 160,
    borderRadius: 80,
  },
  pulseSm: {
    position: "absolute",
    width: 128,
    height: 128,
    borderRadius: 64,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 34,
    fontWeight: "700" as const,
  },
  peerName: {
    fontSize: 30,
    fontWeight: "700" as const,
    letterSpacing: -0.5,
  },
  callStatus: {
    fontSize: 16,
    letterSpacing: 0.3,
  },
  controls: {
    width: "100%",
    alignItems: "center",
    gap: 28,
    paddingHorizontal: 40,
  },
  secondaryControls: {
    flexDirection: "row",
    gap: 20,
    width: "100%",
    justifyContent: "center",
  },
  secondaryBtn: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  btnLabel: { fontSize: 12 },
  hangupBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "#ff4757",
    alignItems: "center",
    justifyContent: "center",
  },
});
