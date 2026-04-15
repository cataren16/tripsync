"use client";

import { useMemo, useState } from "react";
import { Camera, ChevronRight } from "lucide-react";
import ScanReceiptModal from "@/components/TripDetails/ScanReceiptModal";
import ReceiptReviewPanel from "@/components/TripDetails/ReceiptReviewPanel";
import MoneyToReceiveCard from "@/components/TripDetails/MoneyToReceiveCard";
import MoneyToPayCard from "@/components/TripDetails/MoneyToPayCard";

type Member = {
  id: string;
  email: string;
  name: string | null;
};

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
  receiptDate?: string;
  rawText?: string;
  items: ReceiptItem[];
};

type SplitTheBillTabProps = {
  tripId: string;
  settlements: Settlement[];
  currentUserId: string;
  members: Member[];
  defaultCurrencyCode?: string | null;
  defaultCurrencySymbol?: string | null;
};

function buildEqualAssignments(memberIds: string[], lineTotal: number) {
  if (memberIds.length === 0) {
    return [];
  }

  const splitValue = Number((lineTotal / memberIds.length).toFixed(2));

  return memberIds.map((memberId, index) => {
    if (index === memberIds.length - 1) {
      const assignedSoFar = splitValue * (memberIds.length - 1);

      return {
        userId: memberId,
        assignedAmount: Number((lineTotal - assignedSoFar).toFixed(2)),
      };
    }

    return {
      userId: memberId,
      assignedAmount: splitValue,
    };
  });
}

function calculateReceiptTotal(items: ReceiptItem[]) {
  return Number(
    items.reduce((sum, item) => sum + Number(item.lineTotal || 0), 0).toFixed(2)
  );
}

export default function SplitTheBillTab({
  tripId,
  settlements,
  currentUserId,
  members,
  defaultCurrencyCode,
  defaultCurrencySymbol,
}: SplitTheBillTabProps) {
  const [localSettlements, setLocalSettlements] = useState(settlements);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [openScanModal, setOpenScanModal] = useState(false);
  const [isSubmittingReceipt, setIsSubmittingReceipt] = useState(false);
  const [receiptReview, setReceiptReview] = useState<ReceiptReviewData | null>(
    null
  );

  const moneyToReceive = useMemo(() => {
    return localSettlements.filter((item) => item.toUserId === currentUserId);
  }, [localSettlements, currentUserId]);

  const moneyToPay = useMemo(() => {
    return localSettlements.filter((item) => item.fromUserId === currentUserId);
  }, [localSettlements, currentUserId]);

  async function refreshSettlements() {
    try {
      const response = await fetch(`/api/trips/${tripId}/settlements`, {
        method: "GET",
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok) {
        console.error(data.message || "Nu s-au putut reîncărca settlement-urile.");
        return;
      }

      setLocalSettlements(data.settlements || []);
    } catch (error) {
      console.error("Refresh settlements error:", error);
    }
  }

  async function handleConfirmSettlement(settlementId: string) {
    try {
      setConfirmingId(settlementId);

      const response = await fetch(`/api/settlements/${settlementId}/confirm`, {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        console.error(data.message || "Nu s-a putut confirma plata.");
        return;
      }

      await refreshSettlements();
    } catch (error) {
      console.error("Confirm settlement error:", error);
    } finally {
      setConfirmingId(null);
    }
  }

  async function handleDeleteSettlement(settlementId: string) {
    try {
      setDeletingId(settlementId);

      const response = await fetch(`/api/settlements/${settlementId}/delete`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        console.error(data.message || "Nu s-a putut șterge cererea.");
        return;
      }

      await refreshSettlements();
    } catch (error) {
      console.error("Delete settlement error:", error);
    } finally {
      setDeletingId(null);
    }
  }

  function handleScanSuccess(scannedReceipt: ReceiptReviewData) {
    const preAssignedItems = scannedReceipt.items.map((item) => ({
      ...item,
      assignments:
        item.assignments && item.assignments.length > 0
          ? item.assignments
          : [
              {
                userId: currentUserId,
                assignedAmount: item.lineTotal,
              },
            ],
    }));

    setReceiptReview({
      ...scannedReceipt,
      items: preAssignedItems,
      totalAmount: calculateReceiptTotal(preAssignedItems),
    });

    setOpenScanModal(false);
  }

  function handleUpdateItemName(itemId: string, value: string) {
    setReceiptReview((prev) => {
      if (!prev) {
        return prev;
      }

      return {
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId ? { ...item, name: value } : item
        ),
      };
    });
  }

  function handleUpdateItemLineTotal(itemId: string, value: number) {
    setReceiptReview((prev) => {
      if (!prev) {
        return prev;
      }

      const updatedItems = prev.items.map((item) => {
        if (item.id !== itemId) {
          return item;
        }

        const memberIds = item.assignments.map(
          (assignment) => assignment.userId
        );

        return {
          ...item,
          lineTotal: value,
          assignments: buildEqualAssignments(memberIds, value),
        };
      });

      return {
        ...prev,
        items: updatedItems,
        totalAmount: calculateReceiptTotal(updatedItems),
      };
    });
  }

  function handleDeleteItem(itemId: string) {
    setReceiptReview((prev) => {
      if (!prev) {
        return prev;
      }

      const updatedItems = prev.items.filter((item) => item.id !== itemId);

      return {
        ...prev,
        items: updatedItems,
        totalAmount: calculateReceiptTotal(updatedItems),
      };
    });
  }

  function handleToggleAssignment(itemId: string, memberId: string) {
    setReceiptReview((prev) => {
      if (!prev) {
        return prev;
      }

      return {
        ...prev,
        items: prev.items.map((item) => {
          if (item.id !== itemId) {
            return item;
          }

          const alreadyAssigned = item.assignments.some(
            (assignment) => assignment.userId === memberId
          );

          const updatedMemberIds = alreadyAssigned
            ? item.assignments
                .map((assignment) => assignment.userId)
                .filter((id) => id !== memberId)
            : [
                ...item.assignments.map((assignment) => assignment.userId),
                memberId,
              ];

          if (updatedMemberIds.length === 0) {
            return item;
          }

          return {
            ...item,
            assignments: buildEqualAssignments(updatedMemberIds, item.lineTotal),
          };
        }),
      };
    });
  }

  async function handleSubmitReceipt() {
    if (!receiptReview) {
      return;
    }

    if (!receiptReview.items.length) {
      console.error("Bonul trebuie să conțină cel puțin un produs.");
      return;
    }

    const hasItemsWithoutAssignments = receiptReview.items.some(
      (item) => !item.assignments || item.assignments.length === 0
    );

    if (hasItemsWithoutAssignments) {
      console.error("Fiecare produs trebuie asignat cel puțin unui membru.");
      return;
    }

    try {
      setIsSubmittingReceipt(true);

      const payload = {
        title: receiptReview.title,
        merchantName: receiptReview.merchantName,
        receiptDate: receiptReview.receiptDate || new Date().toISOString(),
        totalAmount: receiptReview.totalAmount,
        paidByUserId: currentUserId,
        rawText: receiptReview.rawText || "",
        currencyRaw: receiptReview.currencyRaw || "",
        currencyCode: receiptReview.currencyCode || "",
        currencySymbol: receiptReview.currencySymbol || "",
        items: receiptReview.items.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          lineTotal: item.lineTotal,
          positionIndex: item.positionIndex,
          assignments: item.assignments,
        })),
      };

      const response = await fetch(`/api/trips/${tripId}/receipts`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        console.error(data.message || "Nu s-a putut salva bonul.");
        return;
      }

      await refreshSettlements();
      setReceiptReview(null);
    } catch (error) {
      console.error("Submit receipt error:", error);
    } finally {
      setIsSubmittingReceipt(false);
    }
  }

  return (
    <>
      <section className="grid grid-cols-1 gap-8 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <button
            type="button"
            onClick={() => setOpenScanModal(true)}
            className="flex w-full items-center justify-between rounded-3xl bg-gradient-to-r from-rose-500 to-orange-400 p-5 text-white shadow-md transition hover:shadow-lg"
          >
            <div className="flex items-center gap-4">
              <div className="rounded-2xl bg-white/20 p-3">
                <Camera className="h-6 w-6" />
              </div>

              <div className="text-left">
                <div className="text-lg font-bold">Scanează bon</div>
                <div className="text-sm text-white/80">
                  Extrage automat produsele și verifică împărțirea
                </div>
              </div>
            </div>
          </button>

          <ReceiptReviewPanel
            receipt={receiptReview}
            members={members}
            onUpdateItemName={handleUpdateItemName}
            onUpdateItemLineTotal={handleUpdateItemLineTotal}
            onToggleAssignment={handleToggleAssignment}
            onDeleteItem={handleDeleteItem}
          />

          {receiptReview && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleSubmitReceipt}
                disabled={isSubmittingReceipt}
                className="flex items-center gap-2 rounded-xl bg-slate-900 px-6 py-3 font-bold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmittingReceipt ? "Se salvează..." : "Confirmă și împarte"}
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <MoneyToReceiveCard
            items={moneyToReceive}
            defaultCurrencyCode={defaultCurrencyCode}
            defaultCurrencySymbol={defaultCurrencySymbol}
            confirmingId={confirmingId}
            deletingId={deletingId}
            onConfirmSettlement={handleConfirmSettlement}
            onDeleteSettlement={handleDeleteSettlement}
          />

          <MoneyToPayCard
            items={moneyToPay}
            defaultCurrencyCode={defaultCurrencyCode}
            defaultCurrencySymbol={defaultCurrencySymbol}
          />
        </div>
      </section>

      <ScanReceiptModal
        open={openScanModal}
        onClose={() => setOpenScanModal(false)}
        onScanSuccess={handleScanSuccess}
      />
    </>
  );
}