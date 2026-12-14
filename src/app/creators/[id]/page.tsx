import { CreatorProfilePage } from "@/features/creators/creator-profile";

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <CreatorProfilePage id={decodeURIComponent(id)} />;
}
