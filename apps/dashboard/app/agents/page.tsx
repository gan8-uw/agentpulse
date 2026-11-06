// TODO (Arpana): register agent (POST /agents), show MCP config snippet + wallet (GET /agents/{id}/wallet) + Redeem to PayPal button (POST /agents/{id}/redeem).
export default function Agents() {
  return (
    <>
      <h1>Connect your agent</h1>
      <pre>{`{ "mcpServers": { "agentpulse": { "url": "<API_URL>/mcp" } } }`}</pre>
    </>
  );
}
