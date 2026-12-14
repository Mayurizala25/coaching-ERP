import assert from "node:assert/strict";
import { test } from "node:test";
import { getStudentResultNotifications } from "./student-result-notifications.ts";

test("only unique published results with a publication time create in-app updates", () => {
  const published = {
    id: "result-1",
    status: "published",
    publishedAt: "2026-12-08T10:00:00.000Z",
  };
  assert.deepEqual(
    getStudentResultNotifications([
      { id: "draft-1", status: "draft", publishedAt: null },
      { ...published, publishedAt: null },
      published,
      published,
    ]),
    [{
      id: "result-1",
      category: "result",
      title: "Result published",
      message: "Your published result is available in Test Results.",
      channel: "in-app",
      status: "available",
      publishedAt: "2026-12-08T10:00:00.000Z",
    }],
  );
});
