"use client";

import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, ReceiptText, Trash2, User } from "lucide-react";

type ReceiptAssignment = {
  userId: string;
  assignedAmount: number;
};

type ReceiptItem = {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  positionIndex: number;
  assignments: ReceiptAssignment[];
};

type ReceiptReviewData = {
  title: string;
  merchantName: string;
  totalAmount: number;
  currencyRaw?: string;
  currencyCode?: string;
  currencySymbol?: string;
  items: ReceiptItem[];
};

type Member = {
  id: string;
  email: string;
  name: string | null;
};

type ReceiptReviewPanelProps = {
  receipt: ReceiptReviewData | null;
  members: Member[];
  onUpdateItemName: (itemId: string, value: string) => void;
  onUpdateItemLineTotal: (itemId: string, value: number) => void;
  onToggleAssignment: (itemId: string, memberId: string) => void;
  onDeleteItem: (itemId: string) => void;
};

function getDisplayName(member: Member) {
  return member.name || member.email;
}

function formatMoney(receipt: ReceiptReviewData, amount: number) {
  const symbol = receipt.currencySymbol || "";
  const currencyCode = receipt.currencyCode || "";
  const formattedAmount = amount.toFixed(2);

  if (symbol === "€" || symbol === "$" || symbol === "£") {
    return `${symbol}${formattedAmount}`;
  }

  if (symbol.toLowerCase() === "lei") {
    return `${formattedAmount} lei`;
  }

  if (currencyCode === "RON") {
    return `${formattedAmount} RON`;
  }

  if (symbol) {
    return `${formattedAmount} ${symbol}`;
  }

  if (currencyCode) {
    return `${formattedAmount} ${currencyCode}`;
  }

  return `€${formattedAmount}`;
}

function formatEditableAmount(value: number) {
  if (Number.isInteger(value)) {
    return String(value);
  }

  return String(value).replace(".", ",");
}

function parseEditableAmount(value: string) {
  const normalized = value.replace(",", ".").trim();

  if (!normalized) {
    return null;
  }

  const parsed = Number(normalized);

  if (Number.isNaN(parsed)) {
    return null;
  }

  return parsed;
}

export default function ReceiptReviewPanel({
  receipt,
  members,
  onUpdateItemName,
  onUpdateItemLineTotal,
  onToggleAssignment,
  onDeleteItem,
}: ReceiptReviewPanelProps) {
  const [lineTotalDrafts, setLineTotalDrafts] = useState<Record<string, string>>(
    {}
  );

  useEffect(() => {
    if (!receipt) {
      setLineTotalDrafts({});
      return;
    }

    const nextDrafts: Record<string, string> = {};

    for (const item of receipt.items) {
      nextDrafts[item.id] = formatEditableAmount(item.lineTotal);
    }

    setLineTotalDrafts(nextDrafts);
  }, [receipt]);

  const receiptItems = useMemo(() => receipt?.items || [], [receipt]);

  if (!receipt) {
    return (
      <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50 p-12 text-center text-slate-400">
        Scanează un bon pentru a vedea aici produsele și împărțirea lor.
      </div>
    );
  }

  function handleDraftChange(itemId: string, value: string) {
    const cleanedValue = value.replace(/[^0-9.,]/g, "");

    setLineTotalDrafts((prev) => ({
      ...prev,
      [itemId]: cleanedValue,
    }));
  }

  function commitDraftValue(itemId: string) {
    const currentDraft = lineTotalDrafts[itemId] ?? "";
    const parsedValue = parseEditableAmount(currentDraft);

    const item = receiptItems.find((entry) => entry.id === itemId);

    if (!item) {
      return;
    }

    const finalValue = parsedValue == null ? item.lineTotal : Math.max(0, parsedValue);

    onUpdateItemLineTotal(itemId, finalValue);

    setLineTotalDrafts((prev) => ({
      ...prev,
      [itemId]: formatEditableAmount(finalValue),
    }));
  }

  function handleStepChange(itemId: string, delta: number) {
    const item = receiptItems.find((entry) => entry.id === itemId);

    if (!item) {
      return;
    }

    const parsedDraft = parseEditableAmount(lineTotalDrafts[itemId] ?? "");
    const currentValue = parsedDraft == null ? item.lineTotal : parsedDraft;
    const nextValue = Math.max(0, currentValue + delta);

    onUpdateItemLineTotal(itemId, nextValue);

    setLineTotalDrafts((prev) => ({
      ...prev,
      [itemId]: formatEditableAmount(nextValue),
    }));
  }

  return (
    <div className="overflow-hidden rounded-[28px] border border-orange-100 bg-white shadow-sm">
      <div className="border-b border-slate-200 bg-gradient-to-r from-orange-50 to-rose-50 px-6 py-6 sm:px-8 sm:py-7">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-orange-100 bg-white shadow-sm">
            <ReceiptText className="h-5 w-5 text-orange-500" />
          </div>

          <div className="text-sm font-extrabold uppercase tracking-wide text-orange-600">
            Revizuiește bonul
          </div>
        </div>

        <h3 className="text-2xl font-extrabold text-slate-950 sm:text-[2.1rem]">
          {receipt.title}
        </h3>

        <p className="mt-2 text-lg text-slate-500">{receipt.merchantName}</p>

        <div className="mt-4 text-xl text-slate-500">
          Total:{" "}
          <span className="font-extrabold text-slate-950">
            {formatMoney(receipt, receipt.totalAmount)}
          </span>
        </div>
      </div>

      <div className="max-h-[62vh] space-y-5 overflow-y-auto px-5 py-5 sm:px-8 sm:py-6">
        {receipt.items.map((item) => (
          <div
            key={item.id}
            className="rounded-[26px] border border-orange-200/70 bg-white p-5 shadow-[0_6px_24px_rgba(15,23,42,0.04)]"
          >
            <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-3">
                  <input
                    type="text"
                    value={item.name}
                    onChange={(e) => onUpdateItemName(item.id, e.target.value)}
                    className="min-w-0 flex-1 border-none bg-transparent px-0 py-0 text-[1.05rem] font-extrabold uppercase tracking-tight text-slate-950 outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => onDeleteItem(item.id)}
                    className="mt-0.5 flex h-10 w-10 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-500"
                    title="Șterge produsul"
                  >
                    <Trash2 className="h-5 w-5" />
                  </button>
                </div>

                <div className="mt-2 text-sm text-slate-500">
                  Cantitate: {item.quantity} · Preț unitar:{" "}
                  {formatMoney(receipt, item.unitPrice)}
                </div>
              </div>

              <div className="w-full lg:w-auto">
                <div className="flex w-full items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 lg:min-w-[220px]">
                  <button
                    type="button"
                    onClick={() => handleStepChange(item.id, -1)}
                    className="flex h-12 w-12 items-center justify-center rounded-2xl border border-slate-300 bg-white text-slate-700 shadow-sm transition hover:border-slate-400"
                  >
                    <Minus className="h-5 w-5" />
                  </button>

                  <input
                    type="text"
                    inputMode="decimal"
                    value={lineTotalDrafts[item.id] ?? formatEditableAmount(item.lineTotal)}
                    onChange={(e) => handleDraftChange(item.id, e.target.value)}
                    onBlur={() => commitDraftValue(item.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        commitDraftValue(item.id);
                      }
                    }}
                    className="mx-3 w-full max-w-[84px] bg-transparent text-center text-xl font-extrabold text-slate-950 outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => handleStepChange(item.id, 1)}
                    className="flex h-12 w-12 items-center justify-center rounded-2xl border border-transparent bg-transparent text-slate-700 transition hover:bg-white hover:shadow-sm"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6">
              <div className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-400">
                Atribuie produsul
              </div>

              <div className="flex flex-wrap gap-3">
                {members.map((member) => {
                  const isAssigned = item.assignments.some(
                    (assignment) => assignment.userId === member.id
                  );

                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => onToggleAssignment(item.id, member.id)}
                      className={`rounded-2xl px-5 py-3 text-sm font-bold transition ${
                        isAssigned
                          ? "bg-orange-500 text-white shadow-sm hover:bg-orange-600"
                          : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-slate-300 hover:bg-white"
                      }`}
                    >
                      {getDisplayName(member)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-5 space-y-3">
              {item.assignments.map((assignment, index) => {
                const member = members.find((m) => m.id === assignment.userId);

                return (
                  <div
                    key={`${item.id}-${assignment.userId}-${index}`}
                    className="flex items-center justify-between rounded-2xl bg-slate-50 px-4 py-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-full bg-orange-500 text-white">
                        <User className="h-4 w-4" />
                      </div>

                      <span className="font-semibold text-slate-800">
                        {member ? getDisplayName(member) : assignment.userId}
                      </span>
                    </div>

                    <span className="text-xl font-extrabold text-slate-950">
                      {formatMoney(receipt, assignment.assignedAmount)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}