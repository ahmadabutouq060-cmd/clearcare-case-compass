import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { lovable } from "@/integrations/lovable-client";
import { syncAccount } from "@/lib/dentbridge.functions";

type Account = Awaited<ReturnType<typeof syncAccount>>;
type SignedIn = { id: string; email: string; name: string };
type AuthState = { user: SignedIn | null; loading: boolean; account: Account | null; accountLoading: boolean; accountError: string | null; refreshAccount: () => Promise<unknown> };
const AuthContext = createContext<AuthState>({ user: null, loading: true, account: null, accountLoading: false, accountError: null, refreshAccount: async () => {} });

export function ClinicalAuthProvider({ children }: { children: ReactNode }) {
  const { data: session, isPending } = lovable.auth.useSession();
  const qc = useQueryClient();
  const userId = session?.user.id ?? null;
  const previous = useRef<string | null>(userId);
  useEffect(() => {
    // Nothing private may stay on screen for the next person on this device.
    if (previous.current && previous.current !== userId) qc.clear();
    previous.current = userId;
  }, [userId, qc]);
  const sync = useServerFn(syncAccount);
  const user = session ? { id: session.user.id, email: session.user.email ?? "", name: session.user.name ?? "" } : null;
  // The account is private: it is only requested once a session exists.
  const account = useQuery({ queryKey: ["account", user?.id], queryFn: () => sync(), enabled: Boolean(user), staleTime: 60_000, retry: 1 });
  return (
    <AuthContext.Provider
      value={{
        user,
        loading: !user && isPending,
        account: user ? (account.data ?? null) : null,
        accountLoading: Boolean(user) && account.isPending,
        accountError: account.error ? account.error.message : null,
        refreshAccount: () => qc.invalidateQueries({ queryKey: ["account"] }),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useClinicalAuth() {
  return useContext(AuthContext);
}
