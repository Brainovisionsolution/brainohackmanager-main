import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import RoleRedirect from "@/pages/RoleRedirect";
import Login from "@/pages/auth/Login";
import Signup from "@/pages/auth/Signup";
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

  it("renders public landing page at / for unauthenticated visitors", () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ hackathons: [], stats: { total_hackathons: 0, active_hackathons: 0, total_teams: 0, total_students: 0 } }),
    } as Response);
    renderWithAuth({ user: null, role: null }, "/");
    expect(screen.getAllByText(/BrainO HackVerse/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/How We Conduct National & Campus Hackathons/i)).toBeInTheDocument();
    expect(screen.getByText(/Benefits for Colleges & Students/i)).toBeInTheDocument();
    expect(screen.getByText(/Want to Conduct a Hackathon at Your College/i)).toBeInTheDocument();
  });

  it("renders sticky header and Back to Home options on Login and Signup pages", () => {
    vi.spyOn(AuthContext, "useAuth").mockReturnValue({
      user: null,
      session: null,
      role: null,
      roleApproved: false,
      loading: false,
      signUp: vi.fn(),
      signIn: vi.fn(),
      signOut: vi.fn(),
    });

    const { unmount } = render(
      <MemoryRouter initialEntries={["/login"]}>
        <Login />
      </MemoryRouter>
    );
    expect(screen.getAllByText(/Back to Home/i).length).toBeGreaterThan(0);
    unmount();

    render(
      <MemoryRouter initialEntries={["/signup"]}>
        <Signup />
      </MemoryRouter>
    );
    expect(screen.getAllByText(/Back to Home/i).length).toBeGreaterThan(0);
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
