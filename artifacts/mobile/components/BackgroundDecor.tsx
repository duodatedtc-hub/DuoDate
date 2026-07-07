import { themed } from "@/constants/theme";
import React from "react";
import { StyleSheet, View } from "react-native";

type Variant = "default" | "warm" | "cool";

const ACCENTS: Record<Variant, { a: string; b: string; c: string }> = {
  default: { a: "rgba(76,41,179,0.10)", b: "rgba(52,101,158,0.08)", c: "rgba(179,98,46,0.07)" },
  warm: { a: "rgba(179,98,46,0.10)", b: "rgba(76,41,179,0.08)", c: "rgba(52,101,158,0.06)" },
  cool: { a: "rgba(52,101,158,0.10)", b: "rgba(76,41,179,0.09)", c: "rgba(179,98,46,0.06)" },
};

/**
 * Subtle decorative brand-coloured shapes rendered behind page content.
 * Purely cosmetic — never intercepts touches.
 */
export default function BackgroundDecor({ variant = "default" }: { variant?: Variant }) {
  const c = ACCENTS[variant];
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <View style={[styles.blob, styles.blobTop, { backgroundColor: c.a }]} />
      <View style={[styles.blob, styles.blobRight, { backgroundColor: c.b }]} />
      <View style={[styles.blob, styles.blobBottom, { backgroundColor: c.c }]} />
      <View style={[styles.ring, styles.ringOne]} />
      <View style={[styles.ring, styles.ringTwo]} />
      <View style={[styles.dot, styles.dotOne]} />
      <View style={[styles.dot, styles.dotTwo]} />
      <View style={[styles.dot, styles.dotThree]} />
    </View>
  );
}

const styles = themed((c) => StyleSheet.create({
  blob: { position: "absolute", borderRadius: 999 },
  blobTop: { width: 280, height: 280, top: -120, left: -90 },
  blobRight: { width: 240, height: 240, top: 160, right: -120 },
  blobBottom: { width: 320, height: 320, bottom: -140, left: -60 },
  ring: { position: "absolute", borderRadius: 999, borderWidth: 2 },
  ringOne: { width: 130, height: 130, top: 90, right: 30, borderColor: c.border},
  ringTwo: { width: 80, height: 80, bottom: 120, right: 60, borderColor: c.border},
  dot: { position: "absolute", borderRadius: 999 },
  dotOne: { width: 10, height: 10, top: 140, left: 40, backgroundColor: "rgba(76,41,179,0.18)" },
  dotTwo: { width: 7, height: 7, top: 260, right: 50, backgroundColor: "rgba(52,101,158,0.18)" },
  dotThree: { width: 8, height: 8, bottom: 180, left: 70, backgroundColor: "rgba(179,98,46,0.2)" },
}));
