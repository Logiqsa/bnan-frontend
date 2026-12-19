import { apiRequest } from "@/api/client";

export interface ManualPaymentFields {
  method: "cash" | "bank_transfer" | "instapay" | "wallet" | "other";
  referenceNumber?: string;
  notes?: string;
  receiptImage?: File;
}

const formRequest = (path: string, values: Record<string, unknown>, payment: ManualPaymentFields) => {
  const form = new FormData();
  Object.entries(values).forEach(([key, value]) => {
    if (value === undefined || value === null || value === "") return;
    form.append(key, typeof value === "object" ? JSON.stringify(value) : String(value));
  });
  form.append("method", payment.method);
  if (payment.referenceNumber?.trim()) form.append("referenceNumber", payment.referenceNumber.trim());
  if (payment.notes) form.append("notes", payment.notes);
  if (payment.receiptImage) form.append("receiptImage", payment.receiptImage);
  return apiRequest<{ success: true; data: Record<string, unknown> }>(path, {
    method: "POST",
    headers: { "Idempotency-Key": crypto.randomUUID() },
    body: form,
  });
};

export const adminManualSubscriptionsApi = {
  register: (values: Record<string, unknown>, payment: ManualPaymentFields) =>
    formRequest("/admin/manual-subscriptions/registrations", values, payment),
  renew: (values: Record<string, unknown>, payment: ManualPaymentFields) =>
    formRequest("/admin/manual-subscriptions/renewals", values, payment),
  addSubjects: (values: Record<string, unknown>, payment: ManualPaymentFields) =>
    formRequest("/admin/manual-subscriptions/subject-additions", values, payment),
};
