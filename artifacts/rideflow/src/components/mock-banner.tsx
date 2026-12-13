import { useGetConfig, getGetConfigQueryKey } from "@workspace/api-client-react";

export function MockBanner() {
  const { data } = useGetConfig({ query: { staleTime: 60_000, queryKey: getGetConfigQueryKey() } });
  if (data?.paymentMode !== "mock") return null;
  return (
    <div className="sticky top-0 z-50 bg-red-600 py-1.5 text-center text-xs font-extrabold uppercase tracking-[0.18em] text-white" data-testid="banner-mock-payments">
      Mock payments - NOT NOVAC
    </div>
  );
}
