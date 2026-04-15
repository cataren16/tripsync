import { AzureKeyCredential } from "@azure/core-auth";
import { DocumentAnalysisClient } from "@azure/ai-form-recognizer";

const endpoint = process.env.AZURE_DOCUMENT_INTELLIGENCE_ENDPOINT;
const key = process.env.AZURE_DOCUMENT_INTELLIGENCE_KEY;

if (!endpoint || !key) {
  throw new Error("Azure Document Intelligence env vars are missing.");
}

const client = new DocumentAnalysisClient(
  endpoint,
  new AzureKeyCredential(key)
);

export type NormalizedReceiptItem = {
  id: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  positionIndex: number;
  assignments: {
    userId: string;
    assignedAmount: number;
  }[];
};

export type NormalizedReceiptResult = {
  title: string;
  merchantName: string;
  receiptDate: string;
  totalAmount: number;
  currencyRaw?: string;
  currencyCode?: string;
  currencySymbol?: string;
  rawText: string;
  items: NormalizedReceiptItem[];
};

function getFieldValue(fields: Record<string, any> | undefined, key: string) {
  return fields?.[key]?.value ?? fields?.[key]?.content ?? null;
}

function parseNumber(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.replace(",", ".").replace(/[^\d.-]/g, "");
    const parsed = Number(normalized);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  return 0;
}

function getCurrencyInfo(field: any) {
  if (!field) {
    return {
      amount: 0,
      currencyRaw: "",
      currencyCode: "",
      currencySymbol: "",
    };
  }

  const value = field?.value ?? field?.valueCurrency ?? field;
  const rawValue =
    field?.content ??
    value?.currencySymbol ??
    value?.currencyCode ??
    "";

  return {
    amount: parseNumber(value?.amount ?? value?.value ?? field?.content ?? 0),
    currencyRaw: rawValue,
    currencyCode: value?.currencyCode ?? "",
    currencySymbol: value?.currencySymbol ?? "",
  };
}

function detectCurrencyFromRawText(rawText: string) {
  const upperText = rawText.toUpperCase();

  if (
    upperText.includes("TOTAL LEI") ||
    upperText.includes(" LEI") ||
    upperText.includes(" RON")
  ) {
    return {
      currencyRaw: upperText.includes(" LEI") || upperText.includes("TOTAL LEI") ? "LEI" : "RON",
      currencyCode: "RON",
      currencySymbol: "lei",
    };
  }

  if (upperText.includes(" EUR") || rawText.includes("€")) {
    return {
      currencyRaw: rawText.includes("€") ? "€" : "EUR",
      currencyCode: "EUR",
      currencySymbol: "€",
    };
  }

  if (upperText.includes(" USD") || rawText.includes("$")) {
    return {
      currencyRaw: rawText.includes("$") ? "$" : "USD",
      currencyCode: "USD",
      currencySymbol: "$",
    };
  }

  if (upperText.includes(" GBP") || rawText.includes("£")) {
    return {
      currencyRaw: rawText.includes("£") ? "£" : "GBP",
      currencyCode: "GBP",
      currencySymbol: "£",
    };
  }

  if (upperText.includes(" CHF")) {
    return {
      currencyRaw: "CHF",
      currencyCode: "CHF",
      currencySymbol: "CHF",
    };
  }

  return {
    currencyRaw: "",
    currencyCode: "",
    currencySymbol: "",
  };
}

export async function analyzeReceiptFromBuffer(
  buffer: Buffer
): Promise<NormalizedReceiptResult> {
  const poller = await client.beginAnalyzeDocument("prebuilt-receipt", buffer);
  const result = await poller.pollUntilDone();

  const document = result.documents?.[0];
  const fields = document?.fields;

  const merchantName =
    getFieldValue(fields, "MerchantName") ||
    getFieldValue(fields, "VendorName") ||
    "Bon scanat";

  const transactionDateValue = getFieldValue(fields, "TransactionDate");

  const totalField = fields?.Total || fields?.TotalPrice || null;
  const totalCurrencyInfo = getCurrencyInfo(totalField);

  const rawText =
    result.pages
      ?.flatMap((page) => page.lines?.map((line) => line.content) || [])
      .join("\n") || "";

  const fallbackCurrencyInfo = detectCurrencyFromRawText(rawText);

  const finalCurrencyRaw =
    totalCurrencyInfo.currencyRaw || fallbackCurrencyInfo.currencyRaw;
  const finalCurrencyCode =
    totalCurrencyInfo.currencyCode || fallbackCurrencyInfo.currencyCode;
  const finalCurrencySymbol =
    totalCurrencyInfo.currencySymbol || fallbackCurrencyInfo.currencySymbol;

  const rawItemsField = fields?.Items || fields?.LineItems || null;
  const itemsField = rawItemsField as any;

  const items: NormalizedReceiptItem[] = [];

  if (itemsField?.values && Array.isArray(itemsField.values)) {
    itemsField.values.forEach((entry: any, index: number) => {
      const itemFields = entry.properties || entry.valueObject || entry;

      const name =
        itemFields?.Description?.content ||
        itemFields?.Description?.value ||
        itemFields?.Name?.content ||
        itemFields?.Name?.value ||
        itemFields?.Item?.content ||
        itemFields?.Item?.value ||
        `Produs ${index + 1}`;

      const quantity = parseNumber(
        itemFields?.Quantity?.value ?? itemFields?.Quantity?.content ?? 1
      );

      const unitPriceCurrencyInfo = getCurrencyInfo(
        itemFields?.Price || itemFields?.UnitPrice || null
      );

      const lineTotalCurrencyInfo = getCurrencyInfo(
        itemFields?.TotalPrice || itemFields?.Amount || null
      );

      const unitPrice = unitPriceCurrencyInfo.amount;
      const lineTotal =
        lineTotalCurrencyInfo.amount || unitPrice * (quantity || 1);

      items.push({
        id: `ocr-item-${index + 1}`,
        name,
        quantity: quantity || 1,
        unitPrice,
        lineTotal,
        positionIndex: index,
        assignments: [],
      });
    });
  }

  return {
    title: String(merchantName || "Bon scanat"),
    merchantName: String(merchantName || ""),
    receiptDate: transactionDateValue
      ? new Date(transactionDateValue).toISOString()
      : new Date().toISOString(),
    totalAmount: totalCurrencyInfo.amount,
    currencyRaw: finalCurrencyRaw,
    currencyCode: finalCurrencyCode,
    currencySymbol: finalCurrencySymbol,
    rawText,
    items,
  };
}