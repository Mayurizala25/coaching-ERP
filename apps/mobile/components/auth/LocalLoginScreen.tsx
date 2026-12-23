import { useRef, useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  validateLocalEmail,
} from "@coaching-erp/shared";
import {
  getMobileDemoAccountCredentials,
  type MobilePortalRole,
} from "../../lib/portal-auth";

export default function LocalLoginScreen({
  error,
  onClearError,
  onSubmit,
}: {
  error: string;
  onClearError?: () => void;
  onSubmit: (email: string, password: string) => Promise<void>;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionLock = useRef(false);

  async function submitCredentials(userId: string, submittedPassword: string) {
    if (submissionLock.current) return;

    const normalizedEmail = userId.trim();
    const emailError = validateLocalEmail(normalizedEmail);
    if (emailError) {
      setFormError(emailError);
      return;
    }
    if (!submittedPassword) {
      setFormError("Enter your password.");
      return;
    }

    setFormError("");
    submissionLock.current = true;
    setIsSubmitting(true);
    try {
      await onSubmit(normalizedEmail, submittedPassword);
    } catch (caught) {
      setFormError(
        caught instanceof Error ? caught.message : "Unable to sign in. Try again.",
      );
    } finally {
      submissionLock.current = false;
      setIsSubmitting(false);
    }
  }

  async function submit() {
    await submitCredentials(email, password);
  }

  function fillDemoCredentials(role: MobilePortalRole) {
    const credentials = getMobileDemoAccountCredentials(role);
    setEmail(credentials.email);
    setPassword(credentials.password);
    setShowPassword(false);
    setFormError("");
    onClearError?.();
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View pointerEvents="none" style={styles.ambientGlowTop} />
      <View pointerEvents="none" style={styles.ambientGlowBottom} />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboard}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.stack}>
            <View style={styles.brandRow}>
              <View style={styles.brandCluster}>
                <View style={styles.brandMark} accessibilityElementsHidden>
                  <View style={styles.buildingIcon}>
                    <View style={styles.windowGrid}>
                      <View style={styles.windowDot} />
                      <View style={styles.windowDot} />
                      <View style={styles.windowDot} />
                      <View style={styles.windowDot} />
                      <View style={styles.windowDot} />
                      <View style={styles.windowDot} />
                    </View>
                    <View style={styles.buildingDoor} />
                  </View>
                </View>
                <View>
                  <Text style={styles.brand}>Skillora</Text>
                  <Text style={styles.brandCaption}>Institute ERP</Text>
                </View>
              </View>
              <View style={styles.secureBadge}>
                <View style={styles.secureDot} />
                <Text style={styles.secureText}>SECURE PORTAL</Text>
              </View>
            </View>

            <View style={styles.intro}>
              <Text style={styles.eyebrow}>ONE INSTITUTE · THREE WORKSPACES</Text>
              <Text style={styles.title}>
                Welcome back.{"\n"}Your workspace awaits.
              </Text>
              <Text style={styles.subtitle}>
                Sign in to continue to your workspace.
              </Text>
            </View>

            <View style={styles.card}>
              <View style={styles.cardHeading}>
                <Text style={styles.sectionTitle}>Sign in</Text>
                <Text style={styles.sectionDescription}>
                  Use your institute account. Demo sign-in below stays local to this device.
                </Text>
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Email</Text>
                <TextInput
                  accessibilityLabel="Email"
                  autoCapitalize="none"
                  autoComplete="email"
                  autoCorrect={false}
                  editable={!isSubmitting}
                  keyboardType="email-address"
                  onChangeText={(value) => {
                    setEmail(value);
                    setFormError("");
                    onClearError?.();
                  }}
                  placeholder="you@example.com"
                  placeholderTextColor="#8490a8"
                  returnKeyType="next"
                  style={styles.input}
                  value={email}
                />
              </View>

              <View style={styles.field}>
                <Text style={styles.label}>Password</Text>
                <View style={styles.passwordInput}>
                  <TextInput
                    accessibilityLabel="Password"
                    autoCapitalize="none"
                    autoComplete="current-password"
                    editable={!isSubmitting}
                    onChangeText={(value) => {
                      setPassword(value);
                      setFormError("");
                      onClearError?.();
                    }}
                    onSubmitEditing={() => void submit()}
                    placeholder="Enter your password"
                    placeholderTextColor="#8490a8"
                    returnKeyType="done"
                    secureTextEntry={!showPassword}
                    style={[styles.input, styles.passwordInputField]}
                    value={password}
                  />
                  <Pressable
                    accessibilityLabel={showPassword ? "Hide password" : "Show password"}
                    accessibilityRole="button"
                    accessibilityState={{ selected: showPassword }}
                    disabled={isSubmitting}
                    onPress={() => setShowPassword((visible) => !visible)}
                    style={styles.visibilityButton}
                  >
                    {showPassword ? (
                      <View style={styles.eyeIcon}>
                        <View style={styles.eyePupil} />
                        <View style={styles.eyeSlash} />
                      </View>
                    ) : (
                      <View style={styles.eyeIcon}>
                        <View style={styles.eyePupil} />
                      </View>
                    )}
                  </Pressable>
                </View>
              </View>

              {error || formError ? (
                <Text accessibilityRole="alert" style={styles.error}>
                  {formError || error}
                </Text>
              ) : null}

              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                onPress={() => void submit()}
                style={({ pressed }) => [
                  styles.submitButton,
                  pressed && !isSubmitting && styles.submitButtonPressed,
                  isSubmitting && styles.disabled,
                ]}
              >
                <View style={styles.submitButtonContent}>
                  {isSubmitting ? (
                    <ActivityIndicator color="#10132a" size="small" />
                  ) : null}
                  <Text style={styles.submitText}>
                    {isSubmitting ? "Signing in…" : "Sign in"}
                  </Text>
                  {!isSubmitting ? (
                    <Text style={styles.submitArrow} aria-hidden>→</Text>
                  ) : null}
                </View>
              </Pressable>
            </View>

            <View style={styles.demoPanel}>
              <View style={styles.demoPanelHeader}>
                <View style={styles.demoHeaderText}>
                  <Text style={styles.demoHeading}>Demo accounts</Text>
                  <Text style={styles.demoHint}>
                    Select a role to fill its email. Passwords are never prefilled.
                  </Text>
                </View>
                <Text style={styles.roleCount}>03</Text>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Use Admin demo email"
                disabled={isSubmitting}
                onPress={() => fillDemoCredentials("admin")}
                style={({ pressed }) => [
                  styles.demoCard,
                  styles.adminCard,
                  pressed && styles.demoCardPressed,
                  isSubmitting && styles.disabled,
                ]}
              >
                <View style={[styles.demoIcon, styles.adminIcon]}>
                  <View style={styles.personHead} />
                  <View style={styles.personShoulders} />
                </View>
                <View style={styles.demoText}>
                  <Text style={styles.demoTitle}>Admin</Text>
                  <Text style={styles.demoSubtitle}>Manage institute workspace</Text>
                </View>
                <Text style={styles.demoAction}>Use email <Text style={styles.demoArrow}>→</Text></Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Use Teacher demo email"
                disabled={isSubmitting}
                onPress={() => fillDemoCredentials("teacher")}
                style={({ pressed }) => [
                  styles.demoCard,
                  styles.teacherCard,
                  pressed && styles.demoCardPressed,
                  isSubmitting && styles.disabled,
                ]}
              >
                <View style={[styles.demoIcon, styles.teacherIcon]}>
                  <View style={styles.capTop} />
                  <View style={styles.capBase} />
                  <View style={styles.capTassel} />
                </View>
                <View style={styles.demoText}>
                  <Text style={styles.demoTitle}>Teacher</Text>
                  <Text style={styles.demoSubtitle}>Classes and assigned batches</Text>
                </View>
                <Text style={styles.demoAction}>Use email <Text style={styles.demoArrow}>→</Text></Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Use Student demo email"
                disabled={isSubmitting}
                onPress={() => fillDemoCredentials("student")}
                style={({ pressed }) => [
                  styles.demoCard,
                  styles.studentCard,
                  pressed && styles.demoCardPressed,
                  isSubmitting && styles.disabled,
                ]}
              >
                <View style={[styles.demoIcon, styles.studentIcon]}>
                  <View style={styles.personHead} />
                  <View style={[styles.personShoulders, styles.studentShoulders]} />
                </View>
                <View style={styles.demoText}>
                  <Text style={styles.demoTitle}>Student</Text>
                  <Text style={styles.demoSubtitle}>STU-DEMO-001 · Student portal</Text>
                </View>
                <Text style={styles.demoAction}>Use email <Text style={styles.demoArrow}>→</Text></Text>
              </Pressable>
            </View>

            <Text style={styles.footer}>
              Don’t have an account? <Text style={styles.footerAccent}>Contact us</Text>
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    position: "relative",
    flex: 1,
    overflow: "hidden",
    backgroundColor: "#0a1020",
  },
  keyboard: { flex: 1 },
  content: {
    flexGrow: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 28,
  },
  stack: { width: "100%", maxWidth: 500, alignSelf: "center", gap: 22 },
  ambientGlowTop: {
    position: "absolute",
    top: -130,
    right: -120,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "rgba(110, 93, 220, 0.13)",
  },
  ambientGlowBottom: {
    position: "absolute",
    bottom: -180,
    left: -150,
    width: 340,
    height: 340,
    borderRadius: 170,
    backgroundColor: "rgba(37, 143, 132, 0.09)",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  brandCluster: { flexDirection: "row", alignItems: "center", gap: 11 },
  brandMark: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(173, 160, 255, 0.3)",
    borderRadius: 15,
    backgroundColor: "rgba(114, 100, 220, 0.2)",
  },
  buildingIcon: {
    width: 17,
    height: 19,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 2,
    borderWidth: 1.4,
    borderColor: "#b9adff",
    borderRadius: 2,
  },
  windowGrid: {
    width: 10,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 2,
  },
  windowDot: { width: 2, height: 2, backgroundColor: "#b9adff" },
  buildingDoor: {
    position: "absolute",
    bottom: 0,
    width: 4,
    height: 5,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: "#b9adff",
  },
  brand: { color: "#f4f4fb", fontSize: 13, fontWeight: "700" },
  brandCaption: { marginTop: 3, color: "#8e9ab3", fontSize: 10 },
  secureBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "rgba(148, 163, 184, 0.17)",
    borderRadius: 999,
    backgroundColor: "rgba(19, 28, 47, 0.72)",
  },
  secureDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#64d9b0",
  },
  secureText: { color: "#c5ccda", fontSize: 8, fontWeight: "700", letterSpacing: 1 },
  intro: { marginTop: 8 },
  eyebrow: {
    marginBottom: 10,
    color: "#b7adff",
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.6,
  },
  title: {
    color: "#f7f8ff",
    fontSize: 32,
    fontWeight: "700",
    letterSpacing: -0.8,
  },
  subtitle: { marginTop: 8, color: "#a4adc2", fontSize: 14, lineHeight: 21 },
  card: {
    gap: 17,
    padding: 22,
    borderWidth: 1,
    borderColor: "rgba(157, 170, 204, 0.17)",
    borderRadius: 23,
    backgroundColor: "rgba(20, 29, 48, 0.94)",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.22,
    shadowRadius: 30,
    elevation: 8,
  },
  cardHeading: { gap: 5, marginBottom: 1 },
  sectionTitle: { color: "#f2f3fb", fontSize: 20, fontWeight: "700" },
  sectionDescription: { color: "#929db4", fontSize: 12, lineHeight: 17 },
  field: { gap: 8 },
  label: { color: "#e8ebf5", fontSize: 13, fontWeight: "600" },
  input: {
    minHeight: 52,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: "rgba(149, 162, 192, 0.22)",
    borderRadius: 13,
    color: "#f7f8ff",
    backgroundColor: "rgba(8, 14, 27, 0.58)",
    fontSize: 15,
  },
  passwordInput: { position: "relative", justifyContent: "center" },
  passwordInputField: { paddingRight: 52 },
  visibilityButton: {
    position: "absolute",
    top: 0,
    right: 4,
    bottom: 0,
    width: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  eyeIcon: {
    width: 17,
    height: 11,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#a4afc4",
    borderRadius: 9,
  },
  eyePupil: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#a4afc4",
  },
  eyeSlash: {
    position: "absolute",
    width: 20,
    height: 1,
    transform: [{ rotate: "-35deg" }],
    backgroundColor: "#a4afc4",
  },
  error: {
    padding: 12,
    borderWidth: 1,
    borderColor: "rgba(248, 113, 113, 0.28)",
    borderRadius: 11,
    color: "#fecdd3",
    backgroundColor: "rgba(127, 29, 44, 0.3)",
    fontSize: 13,
    lineHeight: 19,
  },
  submitButton: {
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#b2aaff",
    borderRadius: 13,
    backgroundColor: "#a79dff",
    shadowColor: "#8177e8",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.24,
    shadowRadius: 15,
    elevation: 4,
  },
  submitButtonPressed: { opacity: 0.88, transform: [{ scale: 0.99 }] },
  submitButtonContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
  },
  disabled: { opacity: 0.58 },
  submitText: { color: "#10132a", fontSize: 14, fontWeight: "700" },
  submitArrow: { color: "#302d57", fontSize: 17 },
  demoPanel: {
    gap: 9,
    padding: 18,
    borderWidth: 1,
    borderColor: "rgba(157, 170, 204, 0.15)",
    borderRadius: 21,
    backgroundColor: "rgba(16, 24, 41, 0.76)",
  },
  demoPanelHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    marginBottom: 4,
  },
  demoHeaderText: { flex: 1, gap: 5 },
  demoHeading: { color: "#f0f1f8", fontSize: 14, fontWeight: "700" },
  demoHint: { color: "#929db4", fontSize: 11, lineHeight: 16 },
  roleCount: {
    overflow: "hidden",
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: "rgba(157, 170, 204, 0.15)",
    borderRadius: 8,
    color: "#b7adff",
    fontSize: 10,
    fontWeight: "700",
  },
  demoCard: {
    minHeight: 61,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: "rgba(149, 162, 192, 0.14)",
    borderRadius: 13,
  },
  demoCardPressed: { borderColor: "rgba(172, 165, 255, 0.48)" },
  adminCard: { backgroundColor: "rgba(34, 53, 89, 0.5)" },
  teacherCard: { backgroundColor: "rgba(24, 63, 59, 0.42)" },
  studentCard: { backgroundColor: "rgba(59, 46, 88, 0.46)" },
  demoIcon: {
    width: 36,
    height: 36,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
  },
  adminIcon: { backgroundColor: "rgba(15, 34, 63, 0.85)" },
  teacherIcon: { backgroundColor: "rgba(8, 46, 39, 0.85)" },
  studentIcon: { backgroundColor: "rgba(48, 36, 78, 0.88)" },
  personHead: {
    width: 6,
    height: 6,
    marginBottom: 2,
    borderWidth: 1,
    borderColor: "#8cd8ff",
    borderRadius: 3,
  },
  personShoulders: {
    width: 13,
    height: 7,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: "#8cd8ff",
    borderTopLeftRadius: 7,
    borderTopRightRadius: 7,
  },
  studentShoulders: { borderColor: "#c8b7ff" },
  capTop: {
    width: 15,
    height: 5,
    transform: [{ rotate: "-10deg" }],
    borderRadius: 2,
    backgroundColor: "#78e1be",
  },
  capBase: {
    width: 11,
    height: 1,
    marginTop: 3,
    backgroundColor: "#78e1be",
  },
  capTassel: {
    position: "absolute",
    top: 14,
    right: 8,
    width: 1,
    height: 5,
    backgroundColor: "#78e1be",
  },
  demoText: { minWidth: 0, flex: 1, gap: 4 },
  demoTitle: { color: "#f4f5fb", fontSize: 13, fontWeight: "700" },
  demoSubtitle: { color: "#a1abc0", fontSize: 10, lineHeight: 14 },
  demoAction: { color: "#c6c0ff", fontSize: 10, textAlign: "right" },
  demoArrow: { color: "#c6c0ff" },
  footer: { color: "#8f9ab0", fontSize: 11, textAlign: "center" },
  footerAccent: { color: "#b3aaff", fontWeight: "600" },
});
