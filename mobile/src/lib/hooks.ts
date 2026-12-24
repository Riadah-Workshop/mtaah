import { useMutation, useQuery } from "@tanstack/react-query";
import { router, usePathname } from "expo-router";
import type { Category, Me } from "@shared/types";
import { showToast } from "@/components/toast";
import { api, ApiFail, authClient } from "./api";

export const useCatalog = () => useQuery({ queryKey: ["catalog"], queryFn: () => api<{ categories: Category[]; providers: string[] }>("/catalog"), staleTime: 3_600_000 });

export function useMe() {
  const { data: session, isPending } = authClient.useSession();
  const me = useQuery({ queryKey: ["me", session?.user.id], queryFn: () => api<Me>("/me"), enabled: Boolean(session), refetchInterval: 60_000 });
  return { signedIn: Boolean(session), loading: isPending, me: session ? me.data : undefined, refetch: me.refetch };
}

/** يطلب الدخول قبل إجراء يحتاج إلى حساب ثم يعود المستخدم إلى صفحته */
export function useGate() {
  const { data: session } = authClient.useSession();
  const path = usePathname();
  return (action: () => void) => (session ? action() : router.push({ pathname: "/login", params: { next: path } }));
}

export function useAction<V, T>(work: (v: V) => Promise<T>, done?: (r: T, v: V) => void, quiet?: boolean) {
  return useMutation<T, ApiFail, V>({
    mutationFn: work,
    onSuccess: (r, v) => done?.(r, v),
    onError: (e) => { if (e.status === 401) router.push("/login"); else if (!quiet) showToast(e.message); },
  });
}
