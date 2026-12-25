import { ComparisonResultPage } from "@/features/comparison/ComparisonResultPage";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ComparisonResultPage id={id} />;
}
