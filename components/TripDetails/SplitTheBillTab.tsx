"use client";

import { useMemo, useState } from "react";
import {
  Clock,
  CheckCircle,
  AlertCircle,
  Camera,
  ChevronRight,
} from "lucide-react";
import ScanReceiptModal from "@/components/TripDetails/ScanReceiptModal";
import ReceiptReviewPanel from "@/components/TripDetails/ReceiptReviewPanel";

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
  items: ReceiptItem[];
};

type SplitTheBillTabProps = {
  tripId: string;
  settlements: Settlement[];
  currentUserId: string;
  members: Member[];
};

function getDisplayName(user: { name: string | null; email: string }) {
  return user.name || user.email;
}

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

export default function SplitTheBillTab({
  tripId,
  settlements,
  currentUserId,
  members,
}: SplitTheBillTabProps) {
  const [localSettlements, setLocalSettlements] = useState(settlements);
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [openScanModal, setOpenScanModal] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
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

  const totalToReceive = useMemo(() => {
    return moneyToReceive
      .filter((item) => item.status === "PENDING")
      .reduce((sum, item) => sum + Number(item.amount), 0);
  }, [moneyToReceive]);

  const totalToPay = useMemo(() => {
    return moneyToPay
      .filter((item) => item.status === "PENDING")
      .reduce((sum, item) => sum + Number(item.amount), 0);
  }, [moneyToPay]);

  async function handleConfirmSettlement(settlementId: string) {
    try {
      setConfirmingId(settlementId);

      const response = await fetch(`/api/settlements/${settlementId}/confirm`, {
        method: "POST",
      });

      const data = await response.json();

      if (!response.ok) {
        alert(data.message || "Nu s-a putut confirma plata.");
        setConfirmingId(null);
        return;
      }

      setLocalSettlements((prev) =>
        prev.map((item) =>
          item.id === settlementId
            ? {
                ...item,
                status: "COMPLETED",
                confirmedAt: data.settlement.confirmedAt,
              }
            : item
        )
      );
    } catch {
      alert("A apărut o eroare de rețea.");
    } finally {
      setConfirmingId(null);
    }
  }

  function handleSimulateScan() {
    setIsScanning(true);

    setTimeout(() => {
      setIsScanning(false);
      setOpenScanModal(false);

      const firstMemberId = members[0]?.id || "";
      const secondMemberId = members[1]?.id || "";
      const thirdMemberId = members[2]?.id || "";

      setReceiptReview({
        title: "Cină Tapas Barcelona",
        merchantName: "La Boqueria",
        totalAmount: 85,
        items: [
          {
            id: "1",
            name: "Paella",
            quantity: 1,
            unitPrice: 45,
            lineTotal: 45,
            positionIndex: 0,
            assignments: buildEqualAssignments(
              [firstMemberId, secondMemberId].filter(Boolean),
              45
            ),
          },
          {
            id: "2",
            name: "Sangria x2",
            quantity: 2,
            unitPrice: 10,
            lineTotal: 20,
            positionIndex: 1,
            assignments: buildEqualAssignments(
              [firstMemberId, thirdMemberId].filter(Boolean),
              20
            ),
          },
          {
            id: "3",
            name: "Desert",
            quantity: 1,
            unitPrice: 20,
            lineTotal: 20,
            positionIndex: 2,
            assignments: buildEqualAssignments(
              [secondMemberId].filter(Boolean),
              20
            ),
          },
        ],
      });
    }, 2000);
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

      return {
        ...prev,
        items: prev.items.map((item) => {
          if (item.id !== itemId) {
            return item;
          }

          const memberIds = item.assignments.map((assignment) => assignment.userId);

          return {
            ...item,
            lineTotal: value,
            assignments: buildEqualAssignments(memberIds, value),
          };
        }),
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
            : [...item.assignments.map((assignment) => assignment.userId), memberId];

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

    try {
      setIsSubmittingReceipt(true);

      const payload = {
        title: receiptReview.title,
        merchantName: receiptReview.merchantName,
        receiptDate: new Date().toISOString(),
        totalAmount: receiptReview.totalAmount,
        paidByUserId: currentUserId,
        rawText: "SIMULATED OCR TEXT",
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
        alert(data.message || "Nu s-a putut salva bonul.");
        return;
      }

      alert("Bonul a fost salvat cu succes.");
      window.location.reload();
    } catch {
      alert("A apărut o eroare de rețea.");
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
          <div className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 bg-emerald-50/50 p-6">
              <h3 className="text-lg font-extrabold text-slate-900">
                Bani de primit
              </h3>
              <span className="text-xl font-black text-emerald-600">
                €{totalToReceive.toFixed(2)}
              </span>
            </div>

            <div className="divide-y divide-slate-50">
              {moneyToReceive.length === 0 ? (
                <div className="p-6 text-center text-sm font-medium text-slate-400">
                  Nu ai bani de primit în acest trip.
                </div>
              ) : (
                moneyToReceive.map((item) => (
                  <div key={item.id} className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="font-bold text-slate-900">
                          {getDisplayName(item.fromUser)}
                        </div>
                        <div className="text-sm text-slate-500">{item.title}</div>
                      </div>

                      <div className="text-right">
                        <div className="font-bold text-slate-900">
                          €{Number(item.amount).toFixed(2)}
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
                        <span className="flex items-center gap-2 text-orange-600">
                          <Clock className="h-4 w-4" />
                          În așteptare
                        </span>
                      )}
                    </div>

                    {item.status === "PENDING" && (
                      <button
                        type="button"
                        onClick={() => handleConfirmSettlement(item.id)}
                        disabled={confirmingId === item.id}
                        className="mt-4 w-full rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-70"
                      >
                        {confirmingId === item.id
                          ? "Se confirmă..."
                          : "Confirmă primirea"}
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl border border-slate-100 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 bg-rose-50/50 p-6">
              <h3 className="text-lg font-extrabold text-slate-900">
                Bani de dat
              </h3>
              <span className="text-xl font-black text-rose-600">
                €{totalToPay.toFixed(2)}
              </span>
            </div>

            <div className="divide-y divide-slate-50">
              {moneyToPay.length === 0 ? (
                <div className="p-6 text-center text-sm font-medium text-slate-400">
                  Nu ai datorii în acest trip.
                </div>
              ) : (
                moneyToPay.map((item) => (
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
                          €{Number(item.amount).toFixed(2)}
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
          </div>
        </div>
      </section>

      <ScanReceiptModal
        open={openScanModal}
        isScanning={isScanning}
        onClose={() => setOpenScanModal(false)}
        onSimulateScan={handleSimulateScan}
      />
    </>
  );
}