import { apiRequest } from "./client";

export interface PrivateClassroomOptions {
  curricula: Array<{ _id?: string; id?: string; name: string }>;
  grades: Array<{ _id?: string; id?: string; name: string }>;
  subjects: Array<{ id: string; name: string }>;
  students: Array<{ id: string; fullName: string; email?: string }>;
  teachers: Array<{ id: string; fullName: string; subjectIds: string[] }>;
}

export const supervisorPrivateClassroomApi = {
  options: (curriculumId = "", gradeId = "") => {
    const query = new URLSearchParams();
    if (curriculumId) query.set("curriculumId", curriculumId);
    if (gradeId) query.set("gradeId", gradeId);
    return apiRequest<{ success: true; data: PrivateClassroomOptions }>(`/supervisors/me/private-classroom-options${query.size ? `?${query}` : ""}`);
  },
  create: (body: { name: string; curriculumId: string; gradeId: string; studentId: string; assignments: Array<{ subjectId: string; teacherId: string }> }) =>
    apiRequest<{ success: true; data: { id: string; name: string } }>("/supervisors/me/private-classrooms", { method: "POST", body: JSON.stringify(body) }),
};
