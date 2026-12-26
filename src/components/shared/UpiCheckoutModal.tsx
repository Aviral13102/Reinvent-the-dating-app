"use client";

import * as React from "react";
import { CheckCircle2, Lock, QrCode, Smartphone, Wallet } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { generateQrSvgDataUrl } from "@/lib/qrAndCalendar";
import { formatINR } from "@/lib/utils";

interface UpiCheckoutModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  baseAmountINR: number;
  creditBalanceINR: number;
  extraContent?: React.ReactNode;
  onConfirm: (opts: { useCredit: boolean; upiVpa: string; appName: string }) => Promise<void>;
}

const UPI_APPS = [
  { id: "gpay", label: "GPay", suffix: "@okhdfcbank" },
  { id: "phonepe", label: "PhonePe", suffix: "@ybl" },
  { id: "paytm", label: "Paytm", suffix: "@paytm" },
];

export function UpiCheckoutModal({
  open,
  onClose,
  title,
  subtitle,
  baseAmountINR,
  creditBalanceINR,
  extraContent,
  onConfirm,
}: UpiCheckoutModalProps) {
  const [useCredit, setUseCredit] = React.useState(creditBalanceINR > 0);
  const [mode, setMode] = React.useState<"upi_id" | "qr">("upi_id");
  const [selectedApp, setSelectedApp] = React.useState("gpay");
  const [vpa, setVpa] = React.useState("member@okhdfcbank");
  const [processing, setProcessing] = React.useState(false);

  const creditUsed = useCredit ? Math.min(creditBalanceINR, baseAmountINR) : 0;
  const payable = Math.max(0, baseAmountINR - creditUsed);

  const qrUrl = React.useMemo(
    () =>
      generateQrSvgDataUrl(
        `upi://pay?pa=commontable@icici&pn=CommonTable&am=${payable}&cu=INR`,
        "#1C1613"
      ),
    [payable]
  );

  async function handlePay() {
    setProcessing(true);
    try {
      await onConfirm({ useCredit, upiVpa: vpa, appName: selectedApp });
    } finally {
      setProcessing(false);
    }
  }

  return (
    <Modal open={open} onClose={onClose} title={title} subtitle={subtitle}>
      <div className="space-y-4">
        {extraContent}
        {creditBalanceINR > 0 && (
          <label className="flex items-center justify-between rounded-xl border border-[#CFE3D7] bg-[#E6F2EC] p-3 text-xs cursor-pointer">
            <span className="flex items-center gap-2 font-medium text-[#275840]">
              <Wallet className="h-4 w-4" />
              Apply Commitment Credit ({formatINR(creditBalanceINR)} available)
            </span>
            <input
              type="checkbox"
              checked={useCredit}
              onChange={() => setUseCredit(!useCredit)}
              className="h-4 w-4 accent-[#275840]"
            />
          </label>
        )}

        <div className="rounded-xl bg-[#F4ECE1] p-3.5 text-xs space-y-1.5">
          <div className="flex justify-between text-[#685E56]">
            <span>Pass / Seat Fee</span>
            <span className="font-medium text-[#1C1613]">{formatINR(baseAmountINR)}</span>
          </div>
          {creditUsed > 0 && (
            <div className="flex justify-between text-[#275840]">
              <span>Commitment Credit Applied</span>
              <span>-{formatINR(creditUsed)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-[#E6DBCC] pt-2 text-sm font-semibold text-[#1C1613]">
            <span>Total Payable</span>
            <span>{formatINR(payable)}</span>
          </div>
        </div>

        {payable > 0 && (
          <>
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-[#F4ECE1] p-1">
              <button
                type="button"
                onClick={() => setMode("upi_id")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  mode === "upi_id" ? "bg-white text-[#1C1613] shadow-xs" : "text-[#685E56]"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                UPI App / ID
              </button>
              <button
                type="button"
                onClick={() => setMode("qr")}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  mode === "qr" ? "bg-white text-[#1C1613] shadow-xs" : "text-[#685E56]"
                }`}
              >
                <QrCode className="h-3.5 w-3.5" />
                Scan UPI QR
              </button>
            </div>

            {mode === "upi_id" ? (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  {UPI_APPS.map((app) => (
                    <button
                      key={app.id}
                      type="button"
                      onClick={() => {
                        setSelectedApp(app.id);
                        setVpa(`member${app.suffix}`);
                      }}
                      className={`rounded-xl border py-2 text-xs font-semibold cursor-pointer transition-colors ${
                        selectedApp === app.id
                          ? "border-[#C85A32] bg-[#FCEBE4] text-[#AD4721]"
                          : "border-[#E6DBCC] bg-white text-[#685E56]"
                      }`}
                    >
                      {app.label}
                    </button>
                  ))}
                </div>
                <Input
                  value={vpa}
                  onChange={(e) => setVpa(e.target.value)}
                  placeholder="yourname@okhdfcbank"
                  aria-label="UPI ID"
                />
              </div>
            ) : (
              <div className="flex flex-col items-center rounded-2xl border border-[#E6DBCC] bg-white p-4">
                <img src={qrUrl} alt="UPI Payment QR" className="h-36 w-36" />
                <p className="mt-2 text-[11px] font-medium text-[#685E56]">
                  Scan with GPay, PhonePe or Paytm · commontable@icici
                </p>
              </div>
            )}
          </>
        )}

        <Button
          onClick={handlePay}
          disabled={processing || (payable > 0 && mode === "upi_id" && !vpa.includes("@"))}
          className="w-full btn-gradient-primary text-white"
          size="lg"
        >
          {processing ? (
            "Confirming via UPI…"
          ) : payable === 0 ? (
            <>
              <CheckCircle2 className="h-4 w-4" />
              Confirm with Commitment Credit
            </>
          ) : (
            `Pay ${formatINR(payable)} Securely`
          )}
        </Button>

        <p className="flex items-center justify-center gap-1.5 text-[10px] text-[#685E56]">
          <Lock className="h-3 w-3 text-[#275840]" />
          One-time UPI checkout · No auto-debit mandates · Protected refund guarantee
        </p>
      </div>
    </Modal>
  );
}
