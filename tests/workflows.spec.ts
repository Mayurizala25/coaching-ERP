import { expect, test } from "@playwright/test";

type DemoRole = "admin" | "teacher" | "student";

const demoAccounts: Record<DemoRole, RegExp | string> = {
  admin: /Admin/,
  teacher: /Teacher/,
  student: "Use Student demo email",
};

test.describe.configure({ timeout: 120_000 });

const portalDestinations: Record<DemoRole, RegExp> = {
  admin: /\/admin$/,
  teacher: /\/teacher\/dashboard$/,
  student: /\/student\/dashboard$/,
};

async function signInAsDemo(page: import("@playwright/test").Page, role: DemoRole) {
  await page.goto("/login");
  await page.getByRole("button", { name: demoAccounts[role] }).click();
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(portalDestinations[role]);
  await expect(page.locator("main h1").first()).toBeVisible({ timeout: 15_000 });
}

async function expectRoutesToRender(
  page: import("@playwright/test").Page,
  routes: string[],
) {
  for (const route of routes) {
    await page.goto(route);
    await expect(
      page.locator("main h1").first(),
      `Expected a page heading at ${route}`,
    ).toBeVisible({ timeout: 15_000 });
  }
}

test.describe("Admin workflows", () => {
  test("all current Admin destinations render and student admission advances through step one", async ({ page }) => {
    await signInAsDemo(page, "admin");
    await expectRoutesToRender(page, [
      "/admin",
      "/admin/inquiries",
      "/admin/inquiries/new",
      "/admin/students",
      "/admin/students/new",
      "/admin/teachers",
      "/admin/teachers/new",
      "/admin/batches",
      "/admin/batches/new",
      "/admin/courses",
      "/admin/courses/new",
      "/admin/attendance",
      "/admin/attendance/new",
      "/admin/notifications",
    ]);

    await expect(page.getByRole("link", { name: "Notifications" })).toBeVisible();
    await page.goto("/admin/students/new");
    await page.getByRole("textbox", { name: "First name *" }).fill("QA");
    await page.getByRole("textbox", { name: "Last name *" }).fill("Student");
    await page.getByRole("textbox", { name: "Gender *" }).fill("Other");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Academic Information" }))
      .toBeVisible();
  });

  test("notification template drafts preview, save locally, and survive reload", async ({ page }) => {
    await signInAsDemo(page, "admin");
    await page.goto("/admin/notifications");

    await page.getByLabel("Template name").fill("QA fee reminder");
    await page.getByLabel("Template language").fill("English");
    await page.getByLabel("Message content").fill(
      "Hello {{student_name}}, {{balance_amount}} is pending.",
    );
    await expect(page.getByText("⟦student_name⟧")).toBeVisible();
    await page.getByRole("button", { name: "Save DEMO draft" }).click();
    await expect(
      page.getByRole("status").filter({ hasText: "Nothing was sent." }),
    ).toBeVisible();
    await expect(page.getByText("QA fee reminder")).toBeVisible();

    await page.reload();
    await expect(page.getByText("QA fee reminder")).toBeVisible();
    await expect(page.getByText("DEMO · Local only")).toBeVisible();
  });
});

test.describe("Teacher workflows", () => {
  test("all current Teacher destinations render", async ({ page }) => {
    await signInAsDemo(page, "teacher");
    await expectRoutesToRender(page, [
      "/teacher/dashboard",
      "/teacher/my-timetable",
      "/teacher/my-batches",
      "/teacher/my-students",
      "/teacher/attendance",
      "/teacher/my-courses-materials",
      "/teacher/assignments",
      "/teacher/live-classes",
      "/teacher/my-profile",
    ]);

    await page.goto("/teacher/attendance");
    await expect(page.getByRole("heading", { name: "Attendance marking" })).toBeVisible();
    const attendanceMarks = page.getByLabel(/Attendance for /);
    if (await attendanceMarks.count()) {
      for (let index = 0; index < await attendanceMarks.count(); index += 1) {
        await attendanceMarks.nth(index).selectOption("present");
      }
      await page.getByRole("button", { name: "Save attendance" }).click();
      await expect(page.getByText("Attendance saved to local demo data."))
        .toBeVisible();
    } else {
      await expect(
        page.getByText("No existing attendance sessions"),
      ).toBeVisible();
    }
  });
});

test.describe("Student workflows", () => {
  test("all current Student destinations render and fees remain read-only", async ({ page }) => {
    await signInAsDemo(page, "student");
    await expectRoutesToRender(page, [
      "/student/dashboard",
      "/student/fees-receipts",
      "/student/homework-assignments",
      "/student/live-classes",
      "/student/my-attendance",
      "/student/my-batches",
      "/student/my-courses",
      "/student/my-profile",
      "/student/my-timetable",
      "/student/study-materials",
    ]);

    await page.goto("/student/fees-receipts");
    await expect(page.getByRole("heading", { name: "Fees & Receipts" })).toBeVisible();
    await expect(page.getByText(/Fee records are read-only/)).toBeVisible();
    await expect(page.getByRole("button", { name: /pay/i })).toHaveCount(0);
  });

  test("Student session cannot open Admin or Teacher routes", async ({ page }) => {
    await signInAsDemo(page, "student");
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/student\/dashboard$/);

    await page.goto("/teacher/attendance");
    await expect(page).toHaveURL(/\/student\/dashboard$/);
  });
});
