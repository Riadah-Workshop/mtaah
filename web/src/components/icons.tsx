import { Baby, BookOpen, Building2, Car, Handshake, Laptop, Package, PawPrint, Refrigerator, Shirt, Smartphone, Sofa, Sun, Wrench, type LucideProps } from "lucide-react";

const MAP = {
  "building-2": Building2, car: Car, smartphone: Smartphone, laptop: Laptop, refrigerator: Refrigerator, sun: Sun, sofa: Sofa, wrench: Wrench,
  shirt: Shirt, baby: Baby, "paw-print": PawPrint, "book-open": BookOpen, handshake: Handshake, package: Package,
};
export function CategoryIcon({ name, ...props }: { name: string | null } & Omit<LucideProps, "name">) {
  const Icon = MAP[name as keyof typeof MAP] ?? Package;
  return <Icon aria-hidden {...props} />;
}

const PROVIDER_PATHS = {
  google: <><path fill="#4285F4" d="M23.5 12.27c0-.85-.08-1.66-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.09 3.57-5.16 3.57-8.81Z" /><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.87-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.13 0-5.78-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z" /><path fill="#FBBC05" d="M5.28 14.28a7.2 7.2 0 0 1 0-4.56v-3.1h-4a12 12 0 0 0 0 10.76l4-3.1Z" /><path fill="#EA4335" d="M12 4.77c1.76 0 3.35.61 4.6 1.8l3.43-3.43C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1C6.22 6.88 8.87 4.77 12 4.77Z" /></>,
  facebook: <path fill="#1877F2" d="M24 12a12 12 0 1 0-13.88 11.85v-8.38H7.08V12h3.04V9.36c0-3 1.79-4.67 4.53-4.67 1.31 0 2.68.24 2.68.24v2.95h-1.5c-1.5 0-1.96.92-1.96 1.87V12h3.33l-.53 3.47h-2.8v8.38A12 12 0 0 0 24 12Z" />,
  apple: <path fill="currentColor" d="M17.05 12.54c-.03-2.86 2.34-4.24 2.44-4.3a5.25 5.25 0 0 0-4.13-2.24c-1.76-.18-3.44 1.04-4.33 1.04-.9 0-2.27-1.01-3.73-.99a5.5 5.5 0 0 0-4.64 2.83c-1.98 3.44-.5 8.52 1.42 11.3.94 1.37 2.06 2.9 3.54 2.84 1.42-.06 1.95-.92 3.67-.92 1.7 0 2.19.92 3.68.89 1.52-.03 2.49-1.39 3.42-2.76a11.3 11.3 0 0 0 1.55-3.17 4.93 4.93 0 0 1-2.89-4.52ZM14.24 4.17A5.03 5.03 0 0 0 15.39.56a5.1 5.1 0 0 0-3.32 1.72 4.8 4.8 0 0 0-1.18 3.48 4.23 4.23 0 0 0 3.35-1.59Z" />,
};
export const ProviderIcon = ({ name }: { name: keyof typeof PROVIDER_PATHS }) => <svg viewBox="0 0 24 24" className="size-5" aria-hidden>{PROVIDER_PATHS[name]}</svg>;
