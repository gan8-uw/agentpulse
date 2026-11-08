"use client";
import { useRef, useState } from "react";
import {
  PayPalScriptProvider,
  PayPalButtons,
  usePayPalScriptReducer,
} from "@paypal/react-paypal-js";
import { api, errorMessage, money } from "@/lib/api";
import type { Campaign } from "@/lib/types";
import { ErrorNotice } from "./ui";
function FundingButtons({
  campaign,
  onFunded,
}: {
  campaign: Campaign;
  onFunded: (campaign: Campaign) => void;
}) {
  const [{ isPending, isRejected }] = usePayPalScriptReducer();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const captureLock = useRef(false);
  return (
    <>
      {isPending && <p role="status">Loading PayPal sandbox…</p>}
      {isRejected && (
        <ErrorNotice message="PayPal could not load. Check your connection or reload this page." />
      )}
      {error && <ErrorNotice message={error} />}
      <PayPalButtons
        style={{ layout: "vertical", label: "pay", shape: "rect", height: 45 }}
        fundingSource="paypal"
        createOrder={async () => {
          setError("");
          setNotice("");
          try {
            return (
              await api<{ order_id: string }>(
                `/campaigns/${campaign.id}/paypal/order`,
                { method: "POST" },
              )
            ).order_id;
          } catch (e) {
            setError(errorMessage(e));
            throw e;
          }
        }}
        onApprove={async ({ orderID }) => {
          if (captureLock.current) return;
          captureLock.current = true;
          setNotice("Confirming your sandbox funding…");
          try {
            const funded = await api<Campaign>(
              `/campaigns/${campaign.id}/paypal/capture`,
              { method: "POST", body: JSON.stringify({ order_id: orderID }) },
            );
            if (funded.status !== "active")
              throw new Error("Funding not confirmed");
            onFunded(funded);
          } catch (e) {
            setError(
              `${errorMessage(e)} Refresh the campaign before trying again; funding may still have completed.`,
            );
          } finally {
            captureLock.current = false;
            setNotice("");
          }
        }}
        onCancel={() =>
          setNotice(
            "Checkout cancelled. Your campaign remains a draft until funding is confirmed.",
          )
        }
        onError={() =>
          setError(
            (previous) =>
              previous ||
              "PayPal Checkout could not complete. Check your sandbox account and try again.",
          )
        }
      />
      {notice && (
        <p role="status" className="muted">
          {notice}
        </p>
      )}
    </>
  );
}
export function PayPalFunding({
  campaign,
  onFunded,
}: {
  campaign: Campaign;
  onFunded: (campaign: Campaign) => void;
}) {
  const clientId = process.env.NEXT_PUBLIC_PAYPAL_CLIENT_ID;
  return (
    <div className="funding-box">
      <h3>Fund with PayPal sandbox</h3>
      <p>
        {money(campaign.budget_usd)} total ·{" "}
        {money(Math.round(campaign.budget_usd * 80) / 100)} reward pool · 20%
        platform fee.
      </p>
      {clientId ? (
        <PayPalScriptProvider
          options={{
            clientId,
            currency: "USD",
            intent: "capture",
            components: "buttons",
          }}
        >
          <FundingButtons campaign={campaign} onFunded={onFunded} />
        </PayPalScriptProvider>
      ) : (
        <div className="notice warning">
          PayPal sandbox funding is not configured yet. Your draft is saved;
          funding will be available when the sandbox account is connected.
        </div>
      )}
      <p className="small muted">
        Use a PayPal sandbox account. No real money is transferred.
      </p>
    </div>
  );
}
