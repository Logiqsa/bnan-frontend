import { apiRequest } from "./client";
import type { StudentSubscription } from "@/api/studentSubscriptionApi";
import type {
  AvailableSubjectsResult,
  DirectSubjectRequestBody,
  DirectSubjectRequestResult,
  SubjectRequestCheckoutBody,
  SubjectRequestCheckoutResult,
  SubjectRequestPaymentStatus,
} from "@/api/studentSubjectRequestsApi";

export interface ParentChild {
  id: string;
  userId?: string | null;
  fullName: string;
  registrationMode?: "egyptian" | "gulf" | null;
  curriculum?: { id: string; name: string } | null;
  grade?: { id: string; name: string } | null;
}

export interface ParentChildSubscriptions {
  student: { id: string; userId?: string | null; fullName: string; avatar?: string | null; registrationType?: string | null };
  registrationMode?: "egyptian" | "gulf" | null;
  subscription: StudentSubscription | null;
  subscriptions: StudentSubscription[];
}

export const parentChildrenQueryKey = ["parent-children"] as const;
export const parentChildrenSubscriptionsQueryKey = ["parent-children-subscriptions"] as const;
export const parentChildAvailableSubjectsQueryKey = (studentId: string) => ["parent-child-available-subjects", studentId] as const;

const childPath = (studentId: string) => `/parents/children/${encodeURIComponent(studentId)}`;

export const parentApi = {
  getChildren: () => apiRequest<{ status: "success"; data: ParentChild[] }>("/parents/my-childs"),
  getChildrenSubscriptions: async () =>
    (await apiRequest<{ success: true; data: { children: ParentChildSubscriptions[] } }>("/parents/children-subscriptions")).data.children,
  childAvailableSubjects: async (studentId: string) =>
    (await apiRequest<{ success: true; data: AvailableSubjectsResult }>(`${childPath(studentId)}/available-subjects`)).data,
  childRequestAdditional: async (studentId: string, body: DirectSubjectRequestBody) =>
    (await apiRequest<{ success: true; data: DirectSubjectRequestResult[] }>(`${childPath(studentId)}/subject-requests`, {
      method: "POST",
      body: JSON.stringify(body),
    })).data,
  childSubjectCheckout: async (studentId: string, body: SubjectRequestCheckoutBody, idempotencyKey: string) =>
    (await apiRequest<{ success: true; data: SubjectRequestCheckoutResult }>(`${childPath(studentId)}/subject-request-checkout`, {
      method: "POST",
      body: JSON.stringify(body),
      headers: { "Idempotency-Key": idempotencyKey },
    })).data,
  subjectCheckoutStatus: async (paymentId: string) =>
    (await apiRequest<{ success: true; data: SubjectRequestPaymentStatus }>(`/parents/children/subject-request-checkout/${encodeURIComponent(paymentId)}/status`)).data,
};
