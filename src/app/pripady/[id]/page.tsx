import { CaseDetail } from "@/components/CaseDetail";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ztrata?: string | string[] }>;
}) {
  const { id } = await params;
  const { ztrata } = await searchParams;
  return (
    <CaseDetail
      id={id}
      suggestedLoss={typeof ztrata === "string" ? ztrata : undefined}
    />
  );
}
