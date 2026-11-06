// TODO (Arpana): form -> POST /sites, POST /campaigns, then PayPal button.
// PayPal button: npm i @paypal/react-paypal-js
//   createOrder: () => api(`/campaigns/${id}/paypal/order`, { method: "POST" }).then(r => r.order_id)
//   onApprove:   ({ orderID }) => api(`/campaigns/${id}/paypal/capture`, { method: "POST", body: JSON.stringify({ order_id: orderID }) })
// Needs NEXT_PUBLIC_PAYPAL_CLIENT_ID (sandbox client id, public).
export default function NewCampaign() {
  return <h1>New campaign</h1>;
}
