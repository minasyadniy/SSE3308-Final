import { createClient } from "@supabase/supabase-js";
import { loadEnv } from "vite";
import assert from "node:assert/strict";

const env = loadEnv(
  "development",
  process.cwd(),
  "VITE_"
);

const url = env.VITE_SUPABASE_URL;
const key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
const base = "http://localhost:3000";

if (!url || !key) {
  throw new Error("Missing Supabase configuration.");
}

function client() {
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

const studentA = client();
const studentB = client();

let passed = 0;
let failed = 0;

async function test(name, callback) {
  try {
    await callback();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (error) {
    failed++;
    console.error(`FAIL: ${name}`);
    console.error(error.message);
  }
}

async function login(supabase, email, password) {
  const { data, error } =
    await supabase.auth.signInWithPassword({
      email,
      password,
    });

  if (error) {
    throw new Error("Test account login failed: " + error.message);
  }

  return data.session;
}

async function api(resource, method, session, id, body) {
  const response = await fetch(
    `${base}/api/${resource}` +
    (id ? `?id=${encodeURIComponent(id)}` : ""),
    {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(session
          ? {
              Authorization:
                `Bearer ${session.access_token}`,
            }
          : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    }
  );

  return {
    status: response.status,
    body: await response.json().catch(() => null),
  };
}

async function expectStatus(
  resource, method, session, id, body, status
) {
  const result = await api(
    resource, method, session, id, body
  );

  assert.equal(
    result.status,
    status,
    `Expected ${status}, received ${result.status}`
  );

  return result.body;
}

async function readOne(supabase, table, id) {
  const { data, error } = await supabase
    .from(table)
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw error;

  return data;
}

let sessionA;
let sessionB;

let taskA;
let taskB;
let folderA;
let folderB;

const prefix = `Security test ${Date.now()}`;

try {
  console.log("\n=== TASKBLOOM SECURITY AUDIT ===\n");

  sessionA = await login(
    studentA,
    process.env.TEST_EMAIL_A,
    process.env.TEST_PASSWORD_A
  );

  sessionB = await login(
    studentB,
    process.env.TEST_EMAIL_B,
    process.env.TEST_PASSWORD_B
  );

  assert.notEqual(
    sessionA.user.id,
    sessionB.user.id,
    "Use two different student accounts."
  );

  console.log("Two separate accounts authenticated.\n");

  // =====================================
  // AUTHENTICATION
  // =====================================

  await test("Unauthenticated tasks API blocked", async () => {
    await expectStatus(
      "tasks", "GET", null, null, null, 401
    );
  });

  await test("Unauthenticated folders API blocked", async () => {
    await expectStatus(
      "subjects", "GET", null, null, null, 401
    );
  });

  await test("Invalid access token rejected", async () => {
    await expectStatus(
      "tasks", "GET",
      { access_token: "invalid-token" },
      null, null, 401
    );
  });

  // =====================================
  // CREATE TEMPORARY TEST RECORDS
  // =====================================

  folderA = (await expectStatus(
    "subjects", "POST", sessionA, null,
    { name: `${prefix} A`, colour: "lavender" },
    201
  )).subject;

  folderB = (await expectStatus(
    "subjects", "POST", sessionB, null,
    { name: `${prefix} B`, colour: "yellow" },
    201
  )).subject;

  taskA = (await expectStatus(
    "tasks", "POST", sessionA, null,
    {
      title: `${prefix} A`,
      description: "Temporary automated test",
      due_date: "2027-01-15",
      subject_id: folderA.id,
    },
    201
  )).task;

  taskB = (await expectStatus(
    "tasks", "POST", sessionB, null,
    {
      title: `${prefix} B`,
      subject_id: null,
    },
    201
  )).task;

  await test("Task creation with deadline and folder", async () => {
    const task = await readOne(
      studentA, "tasks", taskA.id
    );

    assert.equal(task.subject_id, folderA.id);
    assert.equal(task.due_date, "2027-01-15");
    assert.equal(task.user_id, sessionA.user.id);
  });

  await test("Standalone task does not require a folder", async () => {
    assert.equal(taskB.subject_id, null);
  });

  // =====================================
  // ACCOUNT ISOLATION
  // =====================================

  await test("Cross-account task read blocked", async () => {
    assert.equal(
      await readOne(studentB, "tasks", taskA.id),
      null
    );
  });

  await test("Cross-account folder read blocked", async () => {
    assert.equal(
      await readOne(studentB, "subjects", folderA.id),
      null
    );
  });

  await test("Tasks API only returns owned records", async () => {
    const result = await expectStatus(
      "tasks", "GET", sessionB, null, null, 200
    );

    assert.ok(
      result.tasks.every(
        task => task.user_id === sessionB.user.id
      )
    );

    assert.ok(
      !result.tasks.some(task => task.id === taskA.id)
    );
  });

  await test("Cross-account task editing blocked", async () => {
    await expectStatus(
      "tasks", "PATCH", sessionB, taskA.id,
      { title: "Unauthorized change" }, 404
    );
  });

  await test("Cross-account task deletion blocked", async () => {
    await expectStatus(
      "tasks", "DELETE", sessionB, taskA.id,
      null, 404
    );
  });

  await test("Cross-account folder editing blocked", async () => {
    await expectStatus(
      "subjects", "PATCH", sessionB, folderA.id,
      { name: "Unauthorized change" }, 404
    );
  });

  await test("Cross-account folder deletion blocked", async () => {
    await expectStatus(
      "subjects", "DELETE", sessionB, folderA.id,
      null, 404
    );
  });

  await test("Cross-account folder assignment blocked", async () => {
    await expectStatus(
      "tasks", "PATCH", sessionB, taskB.id,
      { subject_id: folderA.id }, 400
    );
  });

  // =====================================
  // DIRECT DATABASE WRITE PROTECTION
  // =====================================

  await test("Direct task insertion blocked", async () => {
    const { error } = await studentB
      .from("tasks")
      .insert({
        user_id: sessionB.user.id,
        title: `${prefix} direct insert`,
      });

    assert.equal(error?.code, "42501");
  });

  await test("Direct task update blocked", async () => {
    const { error } = await studentB
      .from("tasks")
      .update({ completed: true })
      .eq("id", taskB.id);

    assert.equal(error?.code, "42501");
  });

  await test("Direct task deletion blocked", async () => {
    const { error } = await studentB
      .from("tasks")
      .delete()
      .eq("id", taskB.id);

    assert.equal(error?.code, "42501");
  });

  await test("Direct folder insertion blocked", async () => {
    const { error } = await studentB
      .from("subjects")
      .insert({
        user_id: sessionB.user.id,
        name: `${prefix} direct folder`,
      });

    assert.equal(error?.code, "42501");
  });

  // =====================================
  // INPUT VALIDATION
  // =====================================

  const invalidInputs = [
    ["Empty title", { title: "" }],
    ["Whitespace title", { title: "   " }],
    ["Long title", { title: "A".repeat(101) }],
    ["Invalid title type", { title: 123 }],
    [
      "Long description",
      { title: "Test", description: "A".repeat(1001) },
    ],
    [
      "Impossible deadline",
      { title: "Test", due_date: "2026-02-30" },
    ],
    [
      "Forged user ID",
      { title: "Test", user_id: sessionA.user.id },
    ],
    [
      "Unauthorized priority field",
      { title: "Test", priority: "high" },
    ],
  ];

  for (const [name, body] of invalidInputs) {
    await test(`${name} rejected`, async () => {
      await expectStatus(
        "tasks", "POST", sessionB, null,
        body, 400
      );
    });
  }

  await test("Invalid completion status rejected", async () => {
    await expectStatus(
      "tasks", "PATCH", sessionB, taskB.id,
      { completed: "yes" }, 400
    );
  });

  await test("Invalid folder colour rejected", async () => {
    await expectStatus(
      "subjects", "PATCH", sessionB, folderB.id,
      { colour: "invalid" }, 400
    );
  });

  // =====================================
  // TASK COMPLETION AND HISTORY
  // =====================================

  await test("Task completion is saved", async () => {
    await expectStatus(
      "tasks", "PATCH", sessionA, taskA.id,
      { completed: true }, 200
    );

    const task = await readOne(
      studentA, "tasks", taskA.id
    );

    assert.equal(task.completed, true);
    assert.ok(task.completed_at);
  });

  await test("Unchecking task resets completion", async () => {
    await expectStatus(
      "tasks", "PATCH", sessionA, taskA.id,
      { completed: false }, 200
    );

    const task = await readOne(
      studentA, "tasks", taskA.id
    );

    assert.equal(task.completed, false);
    assert.equal(task.completed_at, null);
  });

  await test("Repeated completion creates no duplicate history", async () => {
    await expectStatus(
      "tasks", "PATCH", sessionA, taskA.id,
      { completed: true }, 200
    );

    const { data, error } = await studentA
      .from("task_completion_events")
      .select("*")
      .eq("task_id", taskA.id);

    if (error) throw error;

    assert.equal(data.length, 1);
  });

  await test("Other student's completion history is hidden", async () => {
    const { data, error } = await studentB
      .from("task_completion_events")
      .select("*")
      .eq("task_id", taskA.id);

    if (error) throw error;

    assert.equal(data.length, 0);
  });

  // =====================================
  // OPTIONAL FOLDERS AND DEADLINES
  // =====================================

  await test("Removing a deadline works", async () => {
    const result = await expectStatus(
      "tasks", "PATCH", sessionA, taskA.id,
      { due_date: null }, 200
    );

    assert.equal(result.task.due_date, null);
  });

  await test("Deleting folder preserves its tasks", async () => {
    await expectStatus(
      "subjects", "DELETE", sessionA, folderA.id,
      null, 200
    );

    const task = await readOne(
      studentA, "tasks", taskA.id
    );

    assert.ok(task);
    assert.equal(task.subject_id, null);
    assert.equal(task.user_id, sessionA.user.id);
    assert.equal(task.completed, true);
  });

  await test("Deleting task preserves completion history", async () => {
    await expectStatus(
      "tasks", "DELETE", sessionA, taskA.id,
      null, 200
    );

    const { data, error } = await studentA
      .from("task_completion_events")
      .select("*")
      .eq("task_id", taskA.id);

    if (error) throw error;

    assert.equal(data.length, 1);
  });

} catch (error) {
  failed++;

  console.error("\nAudit setup or execution failed:");
  console.error(error.message);

} finally {
  // Remove temporary test tasks and folders.

  const cleanup = [
    ["tasks", sessionA, taskA?.id],
    ["tasks", sessionB, taskB?.id],
    ["subjects", sessionA, folderA?.id],
    ["subjects", sessionB, folderB?.id],
  ];

  for (const [resource, session, id] of cleanup) {
    if (!session || !id) continue;

    try {
      const result = await api(
        resource, "DELETE", session, id
      );

      if (![200, 404].includes(result.status)) {
        console.warn(
          `Cleanup required for ${resource}: ${id}`
        );
      }
    } catch {
      console.warn(
        `Cleanup required for ${resource}: ${id}`
      );
    }
  }

  console.log("\n==============================");
  console.log(`PASSED: ${passed}`);
  console.log(`FAILED: ${failed}`);
  console.log("==============================");

  if (failed === 0) {
    console.log("ALL SECURITY TESTS PASSED.");
  }

  process.exitCode = failed ? 1 : 0;
}
