import { createElement, useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { colors, radius } from "../../theme/theme";
import { MAP_HTML, type MapMarker, type MapMessage } from "./mapHtml";

interface Props {
  markers: MapMarker[];
  photos?: Record<string, string>;
  focus: { id: string; nonce: number } | null;
  height?: number;
}

// Web preview version: the same map page in an iframe.
export function StaffMap({ markers, photos, focus, height = 280 }: Props) {
  const frame = useRef<HTMLIFrameElement | null>(null);
  const loaded = useRef(false);

  const send = (msg: MapMessage) => frame.current?.contentWindow?.postMessage(msg, "*");

  useEffect(() => {
    if (loaded.current) send({ type: "markers", items: markers });
  }, [markers]);

  useEffect(() => {
    if (loaded.current && photos) send({ type: "photos", items: photos });
  }, [photos]);

  useEffect(() => {
    if (loaded.current && focus) send({ type: "focus", id: focus.id });
  }, [focus]);

  return (
    <View style={[styles.box, { height }]}>
      {createElement("iframe", {
        ref: frame,
        srcDoc: MAP_HTML,
        title: "Staff location map",
        style: { border: 0, width: "100%", height: "100%" },
        onLoad: () => {
          loaded.current = true;
          if (photos) send({ type: "photos", items: photos });
          send({ type: "markers", items: markers });
          if (focus) send({ type: "focus", id: focus.id });
        },
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.lg, overflow: "hidden", borderWidth: 1, borderColor: colors.border, backgroundColor: colors.primarySoft },
});
