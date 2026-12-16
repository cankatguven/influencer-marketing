"use client";
import { useQueryState } from "@/hooks/use-navigation-state";

import {
Card,
Input,
TabBar,
Table,
TableBody,
TableCell,
TableHead,
TableHeader,
TableRow,
} from "@/components/ui";

import { DownloadCSV } from "@/lib/download";
import { creatorDirectory } from "@/features/creators/creator-directory";

import {
AIButton,
AIResult,
Avatar,
Badge,
Button,
Empty,
Icon,
Metric,
Modal,
PageHead,
} from "@/components/ui";
import {
money,
now,
type Campaign,
type Participation,
} from "@/lib/model";
import { useStore } from "@/lib/store";
import Link from "next/link";
import { useState } from "react";

export function Payments() {
  const { campaigns, tenant, has, move, log, toast, runAI, busy } = useStore();
  const creators = creatorDirectory(tenant);
  const [filter, setFilter] = useQueryState("filter", "All payments");
  const [search, setSearch] = useQueryState("q", "", { mode: "replace" });
  const [confirm, setConfirm] = useState<{ c: Campaign; p: Participation }[]>(
    [],
  );
  const [prepared, setPrepared] = useState(false);
  const rows = campaigns.flatMap((c) =>
    c.participants
      .filter((p) => !["invited", "declined", "contract"].includes(p.stage))
      .map((p) => ({
        c,
        p,
        creator: creators.find((cr) => cr.id === p.creatorId)!,
      })),
  );
  const eligible = rows.filter(
    (r) =>
      r.p.stage === "published" &&
      r.p.paymentDetails &&
      r.p.invoice &&
      r.c.status === "Active",
  );
  const unpaid = rows.filter((r) => r.p.stage !== "paid");
  const paid = rows.filter((r) => r.p.stage === "paid");
  const visible = rows.filter(
    (r) =>
      `${r.creator.name} ${r.c.title}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (filter === "All payments" ||
        (filter === "Ready to pay"
          ? r.p.stage === "published" && !!r.p.paymentDetails && !!r.p.invoice
          : filter === "Paid"
            ? r.p.stage === "paid"
            : r.p.stage !== "paid" &&
              !(
                r.p.stage === "published" &&
                r.p.paymentDetails &&
                r.p.invoice
              ))),
  );
  return (
    <>
      <PageHead
        eyebrow="GOOD WORK DESERVES A CLEAR FINISH"
        title="Bring it full circle."
        description="Clear fees. Visible progress. A thoughtful end to every collaboration."
        actions={
          <Button
            variant="secondary"
            icon="Download"
            onClick={() =>
              DownloadCSV(
                "dubme-payments.csv",
                ["Creator", "Campaign", "Fee", "Currency", "Status", "Invoice"],
                rows.map((r) => [
                  r.creator.name,
                  r.c.title,
                  r.p.fee,
                  r.c.currency,
                  r.p.stage === "paid"
                    ? "Paid"
                    : r.p.stage === "published"
                      ? "Awaiting payment"
                      : "Awaiting delivery",
                  r.p.invoice || "",
                ]),
              )
            }
          >
            Export payments
          </Button>
        }
      />
      <div className="metrics-grid">
        <Metric
          label="Committed creator fees"
          value={money(rows.reduce((s, r) => s + r.p.fee, 0))}
          sub={`${rows.length} collaborations`}
          icon="Wallet"
        />
        <Metric
          label="Ready for payment"
          value={money(eligible.reduce((s, r) => s + r.p.fee, 0))}
          sub={`${eligible.length} invoices ready`}
          icon="FileCheck2"
        />
        <Metric
          label="Awaiting completion"
          value={money(
            unpaid
              .filter((r) => !eligible.includes(r))
              .reduce((s, r) => s + r.p.fee, 0),
          )}
          sub="Delivery or payment details needed"
          icon="Clock"
        />
        <Metric
          label="Paid to creators"
          value={money(paid.reduce((s, r) => s + r.p.fee, 0))}
          sub={`${paid.length} demo payments completed`}
          icon="CheckCircle2"
        />
      </div>
      <div className="payment-assistant">
        <span className="large-ai-icon">
          <Icon name="Sparkles" size={22} />
        </span>
        <div>
          <h3>A little less admin. A little more peace of mind.</h3>
          <p>
            Let dubme check completed deliveries and prepare eligible payments
            for your review.
          </p>
        </div>
        <AIButton
          disabled={!has("finance")}
          busy={busy === "finance"}
          onClick={() =>
            runAI("finance", () => {
              setPrepared(true);
              log(
                "Finance & payout",
                "Payment batch prepared",
                `${eligible.length} eligible invoices`,
              );
            })
          }
        >
          Prepare payments
        </AIButton>
      </div>
      {prepared && (
        <AIResult
          title={`${eligible.length} payments ready for your review`}
          footnote="Eligibility: approved delivery + invoice + payment details + active campaign. All payouts are simulated."
        >
          <p>
            {eligible.length
              ? `${money(eligible.reduce((s, r) => s + r.p.fee, 0))} can be released across ${eligible.length} creator invoices. Review and approve to update both the brand ledger and creator wallet.`
              : "No eligible invoices yet. Complete a delivery and add payment details in the creator portal."}
          </p>
          {eligible.length > 0 && (
            <Button
              disabled={!has("finance")}
              onClick={() => setConfirm(eligible)}
            >
              Review payment batch
              <Icon name="ArrowRight" size={15} />
            </Button>
          )}
        </AIResult>
      )}
      <TabBar>
        {["All payments", "Ready to pay", "Awaiting completion", "Paid"].map(
          (f) => (
            <button
              key={f}
              className={filter === f ? "active" : ""}
              onClick={() => setFilter(f)}
            >
              {f}
            </button>
          ),
        )}
      </TabBar>
      <div className="toolbar">
        <div className="search-box">
          <Icon name="Search" size={16} />
          <Input
            aria-label="Search payments"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search creator or campaign…"
          />
        </div>
        <span className="toolbar-end muted">{visible.length} payments</span>
      </div>
      {visible.length ? (
        <Card className="table-wrap overflow-x-auto">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeader>Creator</TableHeader>
                <TableHeader>Campaign</TableHeader>
                <TableHeader>Agreed fee</TableHeader>
                <TableHeader>Invoice</TableHeader>
                <TableHeader>Status</TableHeader>
                <TableHeader />
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((r) => {
                const ready =
                  r.p.stage === "published" &&
                  !!r.p.paymentDetails &&
                  !!r.p.invoice;
                return (
                  <TableRow key={r.c.id + r.p.creatorId}>
                    <TableCell>
                      <div className="creator-table-name">
                        <Avatar id={r.creator.id} size={38} />
                        <span>
                          <strong>{r.creator.name}</strong>
                          <small>@{r.creator.handle}</small>
                        </span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Link href={"/campaigns/" + r.c.id}>{r.c.title}</Link>
                      <small className="table-sub">{r.c.product}</small>
                    </TableCell>
                    <TableCell className="strong">
                      {money(r.p.fee, r.c.currency)}
                    </TableCell>
                    <TableCell>
                      {r.p.invoice || (
                        <span className="muted">Not submitted</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        tone={
                          r.p.stage === "paid"
                            ? "green"
                            : ready
                              ? "purple"
                              : "amber"
                        }
                        dot
                      >
                        {r.p.stage === "paid"
                          ? "Paid"
                          : ready
                            ? "Ready to pay"
                            : r.p.stage === "published"
                              ? "Needs payment details"
                              : "Awaiting delivery"}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {ready ? (
                        <Button
                          variant="secondary"
                          disabled={!has("finance") || r.c.status !== "Active"}
                          onClick={() => setConfirm([r])}
                        >
                          Review & pay
                        </Button>
                      ) : r.p.stage === "paid" ? (
                        <span className="paid-date flex gap-[5px] items-center text-[10px] text-success">
                          <Icon name="CheckCheck" size={15} />
                          {new Date(
                            r.p.paymentDate || now(),
                          ).toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "short",
                          })}
                        </span>
                      ) : (
                        <Icon name="Clock" size={16} />
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </Card>
      ) : (
        <Empty
          title="No payments in this view."
          description="Payments follow the progress of your creator collaborations."
          icon="Wallet"
        />
      )}
      <div className="payment-explainer">
        <Icon name="ShieldCheck" size={20} />
        <div>
          <strong>A clear approval, every time.</strong>
          <p>
            AI prepares. Your authorized finance team approves. Creators see the
            same payment status in their portal.
          </p>
        </div>
        <Badge tone="neutral">Demo ledger</Badge>
      </div>
      <Modal
        open={confirm.length > 0}
        onClose={() => setConfirm([])}
        title="A good collaboration, fairly rewarded."
        description="Review the details before recording the demo payment. No money will be transferred."
      >
        <div className="payment-confirm-list">
          {confirm.map((r) => (
            <div key={r.c.id + r.p.creatorId}>
              <Avatar id={r.p.creatorId} size={42} />
              <div>
                <strong>
                  {creators.find((cr) => cr.id === r.p.creatorId)?.name}
                </strong>
                <span>
                  {r.p.invoice} · {r.p.paymentDetails}
                </span>
              </div>
              <b>{money(r.p.fee, r.c.currency)}</b>
            </div>
          ))}
        </div>
        <div className="payment-confirm-total">
          <span>Total payment</span>
          <strong>{money(confirm.reduce((s, r) => s + r.p.fee, 0))}</strong>
        </div>
        <div className="dialog-actions">
          <Button variant="secondary" onClick={() => setConfirm([])}>
            Cancel
          </Button>
          <Button
            disabled={!has("finance")}
            icon="ShieldCheck"
            onClick={() => {
              let count = 0;
              confirm.forEach((r) => {
                if (
                  move(r.c.id, r.p.creatorId, "paid", { paymentDate: now() })
                ) {
                  count++;
                  log(
                    "Finance & payout",
                    "Payout approved",
                    `${r.p.invoice} · ${money(r.p.fee)}`,
                    r.c.id,
                  );
                }
              });
              setConfirm([]);
              setPrepared(false);
              toast(
                `${count} demo payment${count === 1 ? "" : "s"} recorded. Creator wallets updated.`,
              );
            }}
          >
            Approve demo payment
          </Button>
        </div>
      </Modal>
    </>
  );
}
