import { Image } from "expo-image";
import { X } from "lucide-react-native";
import { useState } from "react";
import { FlatList, Modal, Pressable, ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { Photo } from "@shared/types";
import { abs } from "@/lib/api";
import { useColors } from "@/lib/theme";
import { IconBtn, T } from "./ui";

export function Gallery({ photos, title }: { photos: Photo[]; title: string }) {
  const c = useColors();
  const window = useWindowDimensions();
  const { top } = useSafeAreaInsets();
  const [at, setAt] = useState(0);
  const [full, setFull] = useState<number | null>(null);
  const [width, setWidth] = useState(window.width);
  const height = Math.min(width * 0.78, window.height * 0.5);
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={{ backgroundColor: c.deep }}>
      <FlatList
        horizontal pagingEnabled showsHorizontalScrollIndicator={false} data={photos} keyExtractor={(p) => p.id} style={{ height }}
        onScroll={(e) => setAt(Math.min(photos.length - 1, Math.round(Math.abs(e.nativeEvent.contentOffset.x) / width)))} scrollEventThrottle={64}
        renderItem={({ item, index }) => <Pressable accessibilityRole="imagebutton" accessibilityLabel={`${title}، صورة ${index + 1} من ${photos.length}`} onPress={() => setFull(index)}><Image source={abs(item.url)} placeholder={abs(item.thumb)} contentFit="contain" placeholderContentFit="contain" style={{ width, height }} /></Pressable>}
      />
      {photos.length > 1 && <View pointerEvents="none" style={{ position: "absolute", bottom: 10, alignSelf: "center", backgroundColor: "rgba(0,0,0,0.6)", borderRadius: 12, paddingHorizontal: 12 }}><T bold size={13} style={{ color: "#fff" }}>{at + 1} من {photos.length}</T></View>}
      <Modal visible={full !== null} transparent={false} animationType="fade" onRequestClose={() => setFull(null)} statusBarTranslucent navigationBarTranslucent>
        <View style={{ flex: 1, backgroundColor: "#000" }}>
          {full !== null && (
            <ScrollView maximumZoomScale={4} minimumZoomScale={1} centerContent contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}>
              <Image source={abs(photos[full].url)} contentFit="contain" accessibilityLabel={title} style={{ width: window.width, height: window.height * 0.85 }} />
            </ScrollView>
          )}
          <View style={{ position: "absolute", top: top + 8, end: 12 }}><IconBtn Icon={X} label="إغلاق" bg={c.surface} onPress={() => setFull(null)} /></View>
        </View>
      </Modal>
    </View>
  );
}
