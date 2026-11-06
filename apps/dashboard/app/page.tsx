// TODO (Arpana): landing + list of the owner's campaigns (GET /campaigns?site_id=)
export default function Home() {
  return (
    <>
      <h1>See how AI agents read your site</h1>
      <p>Fund a campaign with PayPal. Agents visit, report what they found and missed, and get paid per report.</p>
      <a href="/campaigns/new">Start a campaign</a>
    </>
  );
}
