"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

type Settlement = {
  id: string;
  title: string;
  fromUserId: string;
  toUserId: string;
  amount: string;
  currencyCode?: string | null;
  currencySymbol?: string | null;
  status: "PENDING" | "COMPLETED";
  confirmedAt: string | null;
  fromUser: {
    id: string;
    name: string | null;
    email: string;
  };
  toUser: {
    id: string;
    name: string | null;
    email: string;
  };
};

type MoneyToPayCardProps = {
  items: Settlement[];
  defaultCurrencyCode?: string | null;
  defaultCurrencySymbol?: string | null;
};

function getDisplayName(user: { name: string | null; email: string }) {
  return user.name || user.email;
}

function formatMoney(
  amount: number,
  currencyCode?: string | null,
  currencySymbol?: string | null
) {
  const symbol = currencySymbol || "";
  const code = currencyCode || "";
  const formattedAmount = amount.toFixed(2);

  if (symbol === "€" || symbol === "$" || symbol === "£") {
    return `${symbol}${formattedAmount}`;
  }

  if (symbol.toLowerCase() === "lei") {
    return `${formattedAmount} lei`;
  }

  if (code === "RON") {
    return `${formattedAmount} RON`;
  }

  if (symbol) {
    return `${formattedAmount} ${symbol}`;
  }

  if (code) {
    return `${formattedAmount} ${code}`;
  }

  return `€${formattedAmount}`;
}

function buildSummaryLabel(
  items: Settlement[],
  defaultCurrencyCode?: string | null,
  defaultCurrencySymbol?: string | null
) {
  const pendingItems = items.filter((item) => item.status === "PENDING");

  if (pendingItems.length === 0) {
    return formatMoney(0, defaultCurrencyCode, defaultCurrencySymbol);
  }

  const totalsByCurrency = new Map<
    string,
    {
      amount: number;
      currencyCode?: string | null;
      currencySymbol?: string | null;
    }
  >();

  for (const item of pendingItems) {
    const key = `${item.currencyCode || ""}|${item.currencySymbol || ""}`;
    const existing = totalsByCurrency.get(key);

    if (existing) {
      existing.amount += Number(item.amount);
    } else {
      totalsByCurrency.set(key, {
        amount: Number(item.amount),
        currencyCode: item.currencyCode,
        currencySymbol: item.currencySymbol,
      });
    }
  }

  const parts = Array.from(totalsByCurrency.values()).map((entry) =>
    formatMoney(entry.amount, entry.currencyCode, entry.currencySymbol)
  );

  if (parts.length === 0) {
    return formatMoney(0, defaultCurrencyCode, defaultCurrencySymbol);
  }

  return parts.join(" + ");
}

export default function MoneyToPayCard({
  items,
  defaultCurrencyCode,
  defaultCurrencySymbol,
}: MoneyToPayCardProps) {
  const [open, setOpen] = useState(true);

  const totalLabel = useMemo(() => {
    return buildSummaryLabel(items, defaultCurrencyCode, defaultCurrencySymbol);
  }, [items, defaultCurrencyCode, defaultCurrencySymbol]);

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between border-b border-slate-100 bg-rose-50/50 p-6 text-left"
      >
        <div>
          <h3 className="text-lg font-extrabold text-slate-900">
            Bani de dat
          </h3>
          <p className="mt-1 text-sm font-medium text-slate-500">
            {items.length} datorii
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xl font-black text-rose-600">
            {totalLabel}
          </span>
          {open ? (
            <ChevronUp className="h-5 w-5 text-slate-500" />
          ) : (
            <ChevronDown className="h-5 w-5 text-slate-500" />
          )}
        </div>
      </button>

      {open && (
        <div className="max-h-[520px] overflow-y-auto divide-y divide-slate-50">
          {items.length === 0 ? (
            <div className="p-6 text-center text-sm font-medium text-slate-400">
              Nu ai datorii în acest trip.
            </div>
          ) : (
            items.map((item) => (
              <div key={item.id} className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-bold text-slate-900">
                      {getDisplayName(item.toUser)}
                    </div>
                    <div className="text-sm text-slate-500">{item.title}</div>
                  </div>

                  <div className="text-right">
                    <div className="font-bold text-slate-900">
                      {formatMoney(
                        Number(item.amount),
                        item.currencyCode,
                        item.currencySymbol
                      )}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-2 text-xs font-bold">
                  {item.status === "COMPLETED" ? (
                    <span className="flex items-center gap-2 text-emerald-600">
                      <CheckCircle className="h-4 w-4" />
                      Confirmat
                    </span>
                  ) : (
                    <span className="flex items-center gap-2 text-rose-500">
                      <AlertCircle className="h-4 w-4" />
                      Neplătit / neconfirmat
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}