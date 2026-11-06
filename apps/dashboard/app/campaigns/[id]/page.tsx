// TODO (Arpana): GET /campaigns/{id}/insights + /reports -> stats, ranked fixes, report feed, spend.
export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <h1>Campaign {id}</h1>;
}
