import React, { useRef, useState } from "react";
import {
  Animated,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { useColors } from "@/hooks/useColors";
import { useSocket, type Device } from "@/contexts/SocketContext";
import { useCall } from "@/contexts/CallContext";
import { DeviceCard } from "@/components/DeviceCard";
import { IncomingCallModal } from "@/components/IncomingCallModal";

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const {
    deviceName,
    setDeviceName,
    nearbyDevices,
    isConnected,
    incomingCall,
  } = useSocket();
  const { callState, initiateCall, acceptIncomingCall, rejectIncomingCall } =
    useCall();

  const [nameInput, setNameInput] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  const isSetup = !deviceName;

  async function handleSaveName() {
    const trimmed = nameInput.trim();
    if (!trimmed) {
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 8, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -8, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 6, duration: 60, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 60, useNativeDriver: true }),
      ]).start();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setIsSaving(true);
    await setDeviceName(trimmed);
    setIsSaving(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function handleCallDevice(device: Device) {
    initiateCall(device.socketId, device.name);
  }

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  if (isSetup) {
    return (
      <KeyboardAvoidingView
        style={[styles.flex, { backgroundColor: colors.background }]}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <ScrollView
          contentContainerStyle={[
            styles.setupContainer,
            { paddingTop: topPad + 32, paddingBottom: bottomPad + 32 },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.logoWrap}>
            <View
              style={[
                styles.logoCircle,
                { backgroundColor: colors.primary + "18" },
              ]}
            >
              <Feather name="wifi" size={44} color={colors.primary} />
            </View>
          </View>

          <Text
            style={[
              styles.appTitle,
              { color: colors.foreground, fontFamily: "Inter_700Bold" },
            ]}
          >
            Lancalling
          </Text>
          <Text
            style={[
              styles.setupSubtitle,
              { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
            ]}
          >
            HD voice calls over local Wi-Fi.{"\n"}Zero internet. Zero servers.
          </Text>

          <View style={styles.setupCard}>
            <Text
              style={[
                styles.setupLabel,
                { color: colors.foreground, fontFamily: "Inter_600SemiBold" },
              ]}
            >
              Choose your device name
            </Text>
            <Text
              style={[
                styles.setupHint,
                { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
              ]}
            >
              Others on your network will see this name
            </Text>

            <Animated.View
              style={{ transform: [{ translateX: shakeAnim }] }}
            >
              <TextInput
                style={[
                  styles.nameInput,
                  {
                    backgroundColor: colors.muted,
                    color: colors.foreground,
                    borderColor: colors.border,
                    fontFamily: "Inter_500Medium",
                  },
                ]}
                value={nameInput}
                onChangeText={setNameInput}
                placeholder="e.g. Alice's Phone"
                placeholderTextColor={colors.mutedForeground}
                maxLength={30}
                returnKeyType="done"
                onSubmitEditing={handleSaveName}
                autoFocus
              />
            </Animated.View>

            <TouchableOpacity
              style={[
                styles.startBtn,
                { backgroundColor: colors.primary, opacity: isSaving ? 0.7 : 1 },
              ]}
              onPress={handleSaveName}
              disabled={isSaving}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.startBtnText,
                  { color: colors.primaryForeground, fontFamily: "Inter_600SemiBold" },
                ]}
              >
                {isSaving ? "Connecting…" : "Start"}
              </Text>
              {!isSaving && (
                <Feather
                  name="arrow-right"
                  size={18}
                  color={colors.primaryForeground}
                />
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.featureList}>
            {[
              { icon: "lock" as const, text: "End-to-end encrypted" },
              { icon: "wifi" as const, text: "No internet required" },
              { icon: "user-x" as const, text: "No account or login" },
            ].map((f) => (
              <View style={styles.featureRow} key={f.text}>
                <Feather name={f.icon} size={14} color={colors.primary} />
                <Text
                  style={[
                    styles.featureText,
                    { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
                  ]}
                >
                  {f.text}
                </Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={[styles.flex, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 12,
            borderBottomColor: colors.border,
            backgroundColor: colors.background,
          },
        ]}
      >
        <View>
          <Text
            style={[
              styles.headerTitle,
              { color: colors.foreground, fontFamily: "Inter_700Bold" },
            ]}
          >
            Lancalling
          </Text>
          <View style={styles.headerSubRow}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isConnected ? colors.online : colors.mutedForeground,
                },
              ]}
            />
            <Text
              style={[
                styles.headerSub,
                { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
              ]}
            >
              {isConnected ? `${deviceName}` : "Connecting…"}
            </Text>
          </View>
        </View>
        <View
          style={[
            styles.headerIconWrap,
            { backgroundColor: colors.primary + "18" },
          ]}
        >
          <Feather name="wifi" size={20} color={colors.primary} />
        </View>
      </View>

      <FlatList<Device>
        data={nearbyDevices}
        keyExtractor={(item) => item.socketId}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: bottomPad + 32 },
        ]}
        scrollEnabled={nearbyDevices.length > 0}
        ListHeaderComponent={
          <View>
            <Text
              style={[
                styles.sectionTitle,
                { color: colors.mutedForeground, fontFamily: "Inter_500Medium" },
              ]}
            >
              {nearbyDevices.length > 0
                ? `${nearbyDevices.length} device${nearbyDevices.length > 1 ? "s" : ""} nearby`
                : "Nearby devices"}
            </Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyWrap}>
            <View
              style={[
                styles.emptyIconWrap,
                { backgroundColor: colors.muted },
              ]}
            >
              <Feather name="radio" size={32} color={colors.mutedForeground} />
            </View>
            <Text
              style={[
                styles.emptyTitle,
                { color: colors.foreground, fontFamily: "Inter_600SemiBold" },
              ]}
            >
              {isConnected ? "No devices found" : "Connecting to network…"}
            </Text>
            <Text
              style={[
                styles.emptyText,
                { color: colors.mutedForeground, fontFamily: "Inter_400Regular" },
              ]}
            >
              {isConnected
                ? "Open Lancalling on another device connected to the same Wi-Fi"
                : "Make sure you are on a Wi-Fi network"}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <DeviceCard
            device={item}
            onCall={handleCallDevice}
            disabled={callState !== "idle"}
          />
        )}
      />

      <IncomingCallModal
        visible={!!incomingCall}
        callerName={incomingCall?.callerName ?? ""}
        onAccept={acceptIncomingCall}
        onReject={rejectIncomingCall}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  setupContainer: {
    flexGrow: 1,
    alignItems: "center",
    paddingHorizontal: 28,
  },
  logoWrap: { marginBottom: 20, marginTop: 20 },
  logoCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
  },
  appTitle: {
    fontSize: 34,
    fontWeight: "700" as const,
    letterSpacing: -0.5,
    marginBottom: 10,
    textAlign: "center",
  },
  setupSubtitle: {
    fontSize: 15,
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 36,
  },
  setupCard: {
    width: "100%",
    gap: 10,
    marginBottom: 28,
  },
  setupLabel: {
    fontSize: 17,
    fontWeight: "600" as const,
    marginBottom: 2,
  },
  setupHint: { fontSize: 13, marginBottom: 4 },
  nameInput: {
    height: 52,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    borderWidth: 1,
  },
  startBtn: {
    height: 52,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  startBtnText: { fontSize: 16, fontWeight: "600" as const },
  featureList: { gap: 10, alignSelf: "stretch" },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  featureText: { fontSize: 13 },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: "700" as const,
    letterSpacing: -0.3,
  },
  headerSubRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 2,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  headerSub: { fontSize: 13 },
  headerIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: { padding: 16, paddingTop: 12 },
  sectionTitle: {
    fontSize: 12,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: 12,
    marginLeft: 2,
  },
  emptyWrap: {
    alignItems: "center",
    paddingTop: 60,
    paddingHorizontal: 24,
    gap: 12,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: { fontSize: 18, fontWeight: "600" as const, textAlign: "center" },
  emptyText: { fontSize: 14, textAlign: "center", lineHeight: 20 },
});
