import React, { useEffect, useRef } from "react";
import {
  Animated,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useColors } from "@/hooks/useColors";

interface Props {
  visible: boolean;
  callerName: string;
  onAccept: () => void;
  onReject: () => void;
}

export function IncomingCallModal({ visible, callerName, onAccept, onReject }: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const ringAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }).start();

      const ring = Animated.loop(
        Animated.sequence([
          Animated.timing(ringAnim, {
            toValue: 1.4,
            duration: 600,
            useNativeDriver: true,
          }),
          Animated.timing(ringAnim, {
            toValue: 1,
            duration: 600,
            useNativeDriver: true,
          }),
        ])
      );
      ring.start();

      const hapticLoop = setInterval(() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }, 1500);

      return () => {
        ring.stop();
        clearInterval(hapticLoop);
      };
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, ringAnim, fadeAnim]);

  const initials = callerName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent
    >
      <Animated.View style={[styles.overlay, { opacity: fadeAnim }]}>
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              paddingBottom: insets.bottom + 24,
            },
          ]}
        >
          <Text
            style={[
              styles.label,
              { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
            ]}
          >
            Incoming call
          </Text>

          <Animated.View
            style={[
              styles.avatarOuter,
              {
                backgroundColor: colors.primary + "18",
                transform: [{ scale: ringAnim }],
              },
            ]}
          >
            <View
              style={[
                styles.avatarInner,
                { backgroundColor: colors.primary + "30" },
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
          </Animated.View>

          <Text
            style={[
              styles.callerName,
              { color: colors.foreground, fontFamily: "Inter_700Bold" },
            ]}
          >
            {callerName}
          </Text>
          <Text
            style={[
              styles.subtitle,
              { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
            ]}
          >
            Voice call · Local network
          </Text>

          <View style={styles.actions}>
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: "#ff4757" }]}
              onPress={onReject}
              activeOpacity={0.8}
            >
              <Feather name="phone-off" size={26} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.btn, { backgroundColor: colors.primary }]}
              onPress={onAccept}
              activeOpacity={0.8}
            >
              <Feather name="phone" size={26} color={colors.primaryForeground} />
            </TouchableOpacity>
          </View>
        </View>
      </Animated.View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    justifyContent: "flex-end",
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    alignItems: "center",
    paddingTop: 32,
    paddingHorizontal: 32,
    gap: 12,
  },
  label: {
    fontSize: 13,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  avatarOuter: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 8,
  },
  avatarInner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 28,
    fontWeight: "700" as const,
  },
  callerName: {
    fontSize: 26,
    fontWeight: "700" as const,
    marginTop: 4,
  },
  subtitle: {
    fontSize: 14,
    marginBottom: 8,
  },
  actions: {
    flexDirection: "row",
    gap: 48,
    marginTop: 24,
    marginBottom: 8,
  },
  btn: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
  },
});
