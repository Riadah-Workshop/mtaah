import { Baby, BookOpen, Building2, Car, Handshake, Laptop, Package, PawPrint, Refrigerator, Shirt, Smartphone, Sofa, Sun, Wrench, type LucideIcon } from "lucide-react-native";

const MAP: Record<string, LucideIcon> = {
  "building-2": Building2, car: Car, smartphone: Smartphone, laptop: Laptop, refrigerator: Refrigerator, sun: Sun, sofa: Sofa, wrench: Wrench,
  shirt: Shirt, baby: Baby, "paw-print": PawPrint, "book-open": BookOpen, handshake: Handshake, package: Package,
};
export function CategoryIcon({ name, size, color }: { name: string | null; size: number; color: string }) {
  const Icon = MAP[name ?? ""] ?? Package;
  return <Icon size={size} color={color} strokeWidth={1.8} />;
}
