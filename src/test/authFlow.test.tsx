import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import RoleRedirect from "@/pages/RoleRedirect";
import * as AuthContext from "@/contexts/AuthContext";

function renderWithAuth(
  authOverrides: Partial<ReturnType<typeof AuthContext.useAuth>>,
  initialPath = "/"
) {
  vi.spyOn(AuthContext, "useAuth").mockReturnValue({
    user: null,
    session: null,
    role: null,
    roleApproved: false,
    loading: false,
    signUp: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
    ...authOverrides,
  });

  return render(
    <MemoryRouter initialEntries={[initialPath]}>
      <Routes>
        <Route path="/" element={<RoleRedirect />} />
        <Route path="/login" element={<div>Login Page</div>} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <div>Admin Area</div>
            </ProtectedRoute>
          }
        />
        <Route
          path="/jury"
          element={
            <ProtectedRoute allowedRoles={["jury"]}>
              <div>Jury Area</div>
            </ProtectedRoute>
          }
        />
        <Route
          path="/student"
          element={
            <ProtectedRoute allowedRoles={["student"]}>
              <div>Student Area</div>
            </ProtectedRoute>
          }
        />
      </Routes>
    </MemoryRouter>
  );
}

describe("Auth routing and role guards", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("redirects unauthenticated users to /login", () => {
    renderWithAuth({ user: null, role: null }, "/");
    expect(screen.getByText("Login Page")).toBeInTheDocument();
  });

  it("redirects admin from / to /admin", () => {
    renderWithAuth(
      {
        user: { id: "1", email: "admin@test.com", role: "admin", full_name: "Admin" },
        role: "admin",
        roleApproved: true,
      },
      "/"
    );
    expect(screen.getByText("Admin Area")).toBeInTheDocument();
  });

  it("blocks unapproved jury with Pending Approval screen", () => {
    renderWithAuth(
      {
        user: { id: "2", email: "jury@test.com", role: "jury", full_name: "Jury", approved: 0 },
        role: "jury",
        roleApproved: false,
      },
      "/jury"
    );
    expect(screen.getByText("Pending Approval")).toBeInTheDocument();
  });

  it("allows approved jury into /jury", () => {
    renderWithAuth(
      {
        user: { id: "2", email: "jury@test.com", role: "jury", full_name: "Jury", approved: 1 },
        role: "jury",
        roleApproved: true,
      },
      "/jury"
    );
    expect(screen.getByText("Jury Area")).toBeInTheDocument();
  });

  it("redirects student away from /admin to /student", () => {
    renderWithAuth(
      {
        user: { id: "3", email: "stu@test.com", role: "student", full_name: "Student", approved: 1 },
        role: "student",
        roleApproved: true,
      },
      "/admin"
    );
    expect(screen.getByText("Student Area")).toBeInTheDocument();
  });
});
