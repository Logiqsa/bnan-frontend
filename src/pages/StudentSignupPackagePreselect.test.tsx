import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { catalogApi } from "@/api/catalogApi";
import { STUDENT_SIGNUP_DRAFT_KEY } from "@/lib/studentSignupSession";
import { LanguageProvider } from "@/i18n/LanguageContext";
import StudentSignup from "./StudentSignup";

vi.mock("@/portal/PortalAuthContext", () => ({ usePortalAuth: () => ({ login: vi.fn() }) }));
vi.mock("@/api/catalogApi", () => ({
  catalogApi: {
    curriculums: vi.fn(),
    grades: vi.fn(),
    subjects: vi.fn(),
    packages: vi.fn(),
  },
}));

const delayed = <T,>(value: T, ms = 30) => new Promise<T>((resolve) => setTimeout(() => resolve(value), ms));

describe("StudentSignup package preselection", () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.mocked(catalogApi.curriculums).mockImplementation(() => delayed({
      data: [
        { id: "gulf-1", name: "المنهج الكويتي", registrationMode: "gulf" },
        { id: "eg-1", name: "المنهج المصري", registrationMode: "egyptian" },
      ],
    }) as never);
    vi.mocked(catalogApi.grades).mockResolvedValue({ data: [{ id: "grade-1", name: "الصف الأول", isActive: true }] } as never);
    vi.mocked(catalogApi.subjects).mockResolvedValue({ data: [] } as never);
    vi.mocked(catalogApi.packages).mockImplementation((curriculumId: string) => Promise.resolve({
      data: curriculumId === "gulf-1"
        ? [
            { id: "kw-basic", name: "باقة 4 ساعات", curriculum: "gulf-1", price: 20, currency: "KWD", accessScope: "shared_subjects", isActive: true },
            { id: "kw-plus", name: "باقة 8 ساعات", curriculum: "gulf-1", price: 35, currency: "KWD", accessScope: "shared_subjects", isActive: true },
          ]
        : [],
    }) as never);
  });

  it("keeps the package chosen with Subscribe now, even over an older draft", async () => {
    sessionStorage.setItem(STUDENT_SIGNUP_DRAFT_KEY, JSON.stringify({
      step: 2,
      curriculumId: "gulf-1",
      gradeId: "grade-1",
      packageId: "kw-basic",
    }));

    render(
      <MemoryRouter initialEntries={["/register/student?curriculum=gulf-1&package=kw-plus"]}>
        <LanguageProvider>
          <StudentSignup />
        </LanguageProvider>
      </MemoryRouter>,
    );

    const chosen = await screen.findByRole("button", { name: /باقة 8 ساعات/ });
    await waitFor(() => expect(chosen.className).toContain("bg-secondary/10"));
    expect(screen.getByRole("button", { name: /باقة 4 ساعات/ }).className).not.toContain("bg-secondary/10");
  });
});
