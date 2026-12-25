import { IdentificationResultPage } from "@/features/identification/IdentificationResultPage";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <IdentificationResultPage id={id} />;
}
