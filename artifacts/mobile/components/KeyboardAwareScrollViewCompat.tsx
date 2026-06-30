import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ScrollViewProps,
} from "react-native";

type Props = ScrollViewProps & {
  /** Extra offset (e.g. header height) applied to the keyboard avoidance. */
  keyboardVerticalOffset?: number;
};

/**
 * Keyboard-aware scroll container built on React Native's built-in
 * KeyboardAvoidingView + ScrollView (no native modules), so it works in the
 * standard Expo Go client. The public surface matches what consumers used
 * before, so callers don't need to change.
 */
export function KeyboardAwareScrollViewCompat({
  children,
  keyboardShouldPersistTaps = "handled",
  keyboardVerticalOffset = 0,
  style,
  ...props
}: Props) {
  if (Platform.OS === "web") {
    return (
      <ScrollView
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        style={style}
        {...props}
      >
        {children}
      </ScrollView>
    );
  }
  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
      keyboardVerticalOffset={keyboardVerticalOffset}
    >
      <ScrollView
        keyboardShouldPersistTaps={keyboardShouldPersistTaps}
        style={style}
        {...props}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
