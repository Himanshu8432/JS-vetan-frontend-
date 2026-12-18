import { useEffect, useRef } from "react";
import { StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import { colors, radius } from "../../theme/theme";
import { MAP_HTML, type MapMarker, type MapMessage } from "./mapHtml";

interface Props {
  markers: MapMarker[];
  focus: { id: string; nonce: number } | null;
  height?: number;
}

// Phone version: the map page runs in a WebView and we send it messages as the data changes.
export function StaffMap({ markers, focus, height = 280 }: Props) {
  const ref = useRef<WebView<unknown>>(null);
  const loaded = useRef(false);

  const send = (msg: MapMessage) => {
    // The page reads the message as JSON text; JSON.stringify twice makes it a safe JS string literal.
    ref.current?.injectJavaScript(`window.dispatchEvent(new MessageEvent("message",{data:${JSON.stringify(JSON.stringify(msg))}}));true;`);
  };

  useEffect(() => {
    if (loaded.current) send({ type: "markers", items: markers });
  }, [markers]);

  useEffect(() => {
    if (loaded.current && focus) send({ type: "focus", id: focus.id });
  }, [focus]);

  return (
    <View style={[styles.box, { height }]}>
      <WebView<unknown>
        ref={ref}
        originWhitelist={["https://*", "about:*"]}
        source={{ html: MAP_HTML, baseUrl: "https://vetan.app/" }}
        onLoadEnd={() => {
          loaded.current = true;
          send({ type: "markers", items: markers });
          if (focus) send({ type: "focus", id: focus.id });
        }}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        nestedScrollEnabled
        style={{ backgroundColor: colors.primarySoft }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: radius.lg, overflow: "hidden", borderWidth: 1, borderColor: colors.border, backgroundColor: colors.primarySoft },
});
