import { Check, ChevronDown } from "lucide-react-native";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useColors } from "@/lib/theme";
import { Sheet, T } from "./ui";

export function Select({ label, value, options, empty, onChange }: { label: string; value: string; options: [value: string, label: string][]; empty: string; onChange: (v: string) => void }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const shown = options.find(([v]) => v === value)?.[1] ?? empty;
  return (
    <View style={{ gap: 4 }}>
      <T bold>{label}</T>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${shown}`} onPress={() => setOpen(true)} style={{ flexDirection: "row", alignItems: "center", minHeight: 50, borderWidth: 1, borderColor: c.field, borderRadius: 14, backgroundColor: c.surface, paddingHorizontal: 14 }}>
        <T style={{ flex: 1 }} color={value ? "ink" : "muted"} numberOfLines={1}>{shown}</T><ChevronDown size={18} color={c.muted} />
      </Pressable>
      <Sheet open={open} onClose={() => setOpen(false)} title={label}>
        <View>
          {[["", empty] as [string, string], ...options].map(([v, l]) => (
            <Pressable key={v} accessibilityRole="button" accessibilityState={{ selected: v === value }} onPress={() => { onChange(v); setOpen(false); }} style={{ minHeight: 48, flexDirection: "row", alignItems: "center" }}>
              <T style={{ flex: 1 }} bold={v === value}>{l}</T>{v === value && <Check size={20} color={c.brand} />}
            </Pressable>
          ))}
        </View>
      </Sheet>
    </View>
  );
}
