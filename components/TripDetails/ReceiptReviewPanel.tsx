"use client";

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
};

function getDisplayName(member: Member) {
  return member.name || member.email;
}

export default function ReceiptReviewPanel({
  receipt,
  members,
  onUpdateItemName,
  onUpdateItemLineTotal,
  onToggleAssignment,
}: ReceiptReviewPanelProps) {
  if (!receipt) {
    return (
      <div className="rounded-3xl border-2 border-dashed border-slate-200 bg-slate-50 p-12 text-center text-slate-400">
        Scanează un bon pentru a vedea aici produsele și împărțirea lor.
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-6 sm:p-8">
        <div className="mb-2 text-sm font-bold uppercase tracking-wide text-orange-600">
          Revizuiește bonul
        </div>

        <h3 className="text-2xl font-extrabold text-slate-900">
          {receipt.title}
        </h3>

        <p className="mt-1 text-slate-500">{receipt.merchantName}</p>

        <div className="mt-4 text-lg font-bold text-slate-900">
          Total: €{receipt.totalAmount.toFixed(2)}
        </div>
      </div>

      <div className="divide-y divide-slate-50">
        {receipt.items.map((item) => (
          <div key={item.id} className="p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex-1">
                <input
                  type="text"
                  value={item.name}
                  onChange={(e) => onUpdateItemName(item.id, e.target.value)}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-lg font-bold text-slate-900 outline-none transition focus:border-orange-400"
                />

                <div className="mt-2 text-sm text-slate-500">
                  Cantitate: {item.quantity} · Preț unitar: €
                  {item.unitPrice.toFixed(2)}
                </div>
              </div>

              <div className="w-full sm:w-36">
                <input
                  type="number"
                  step="0.01"
                  value={item.lineTotal}
                  onChange={(e) =>
                    onUpdateItemLineTotal(item.id, Number(e.target.value))
                  }
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-right font-bold text-slate-900 outline-none transition focus:border-orange-400"
                />
              </div>
            </div>

            <div className="mt-5">
              <div className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-400">
                Atribuie produsul
              </div>

              <div className="flex flex-wrap gap-2">
                {members.map((member) => {
                  const isAssigned = item.assignments.some(
                    (assignment) => assignment.userId === member.id
                  );

                  return (
                    <button
                      key={member.id}
                      type="button"
                      onClick={() => onToggleAssignment(item.id, member.id)}
                      className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                        isAssigned
                          ? "border-orange-400 bg-orange-50 text-orange-600"
                          : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {getDisplayName(member)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 space-y-2">
              {item.assignments.map((assignment, index) => {
                const member = members.find((m) => m.id === assignment.userId);

                return (
                  <div
                    key={`${item.id}-${assignment.userId}-${index}`}
                    className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm"
                  >
                    <span className="font-medium text-slate-700">
                      {member ? getDisplayName(member) : assignment.userId}
                    </span>
                    <span className="font-bold text-slate-900">
                      €{assignment.assignedAmount.toFixed(2)}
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