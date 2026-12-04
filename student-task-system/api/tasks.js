
import { createServerClients } from "../server/supabase.js";

const allowedMethods = [
  "GET",
  "POST",
  "PATCH",
  "DELETE",
];

function validTitle(title) {
  return (
    typeof title === "string" &&
    title.trim().length >= 1 &&
    title.trim().length <= 100
  );
}

function validUUID(value) {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
      .test(value)
  );
}

function validBody(body) {
  return (
    body !== null &&
    typeof body === "object" &&
    !Array.isArray(body)
  );
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  // ========================================
  // 1. VALIDATE HTTP METHOD
  // ========================================

  if (!allowedMethods.includes(req.method)) {
    res.setHeader("Allow", allowedMethods.join(", "));

    return res.status(405).json({
      error: "Method not allowed.",
    });
  }

  // ========================================
  // 2. CHECK AUTHORIZATION HEADER
  // ========================================

  const authorization = req.headers.authorization;

  if (
    typeof authorization !== "string" ||
    !authorization.startsWith("Bearer ")
  ) {
    return res.status(401).json({
      error: "Please log in first.",
    });
  }

  const token = authorization.slice(7).trim();

  if (!token) {
    return res.status(401).json({
      error: "Missing access token.",
    });
  }

  try {
    const {
      authClient,
      adminClient,
    } = createServerClients();

    // ======================================
    // 3. VERIFY USER IDENTITY
    // ======================================

    const {
      data: { user },
      error: authError,
    } = await authClient.auth.getUser(token);

    if (authError || !user) {
      return res.status(401).json({
        error: "Invalid or expired session.",
      });
    }

    const userId = user.id;

    // Never accept user_id from the browser.
    // Always use the verified user's ID.

    // ======================================
    // 4. READ TASKS
    // ======================================

    if (req.method === "GET") {
      const { data, error } = await adminClient
        .from("tasks")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", {
          ascending: false,
        });

      if (error) throw error;

      return res.status(200).json({
        success: true,
        tasks: data,
      });
    }

    // ======================================
    // 5. CREATE TASK
    // ======================================

    if (req.method === "POST") {
      const body = req.body;

      if (
        !validBody(body) ||
        Object.keys(body).some(
          (key) => key !== "title"
        ) ||
        !validTitle(body.title)
      ) {
        return res.status(400).json({
          error: "Task title must contain 1–100 characters.",
        });
      }

      const { data, error } = await adminClient
        .from("tasks")
        .insert({
          user_id: userId,
          title: body.title.trim(),
          completed: false,
        })
        .select()
        .single();

      if (error) throw error;

      return res.status(201).json({
        success: true,
        message: "Task created successfully.",
        task: data,
      });
    }

    // ======================================
    // 6. VALIDATE TASK ID
    // ======================================

    const taskId = req.query.id;

    if (!validUUID(taskId)) {
      return res.status(400).json({
        error: "Invalid task ID.",
      });
    }

    // ======================================
    // 7. UPDATE / TOGGLE TASK
    // ======================================

    if (req.method === "PATCH") {
      const body = req.body;

      if (
        !validBody(body) ||
        Object.keys(body).some(
          (key) =>
            key !== "title" &&
            key !== "completed"
        )
      ) {
        return res.status(400).json({
          error: "Invalid update fields.",
        });
      }

      const updates = {};

      if (Object.hasOwn(body, "title")) {
        if (!validTitle(body.title)) {
          return res.status(400).json({
            error: "Task title must contain 1–100 characters.",
          });
        }

        updates.title = body.title.trim();
      }

      if (Object.hasOwn(body, "completed")) {
        if (typeof body.completed !== "boolean") {
          return res.status(400).json({
            error: "Completion status must be true or false.",
          });
        }

        updates.completed = body.completed;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({
          error: "No valid update fields provided.",
        });
      }

      const { data, error } = await adminClient
        .from("tasks")
        .update(updates)
        .eq("id", taskId)
        .eq("user_id", userId)
        .select()
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        return res.status(404).json({
          error: "Task not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Task updated successfully.",
        task: data,
      });
    }

    // ======================================
    // 8. DELETE TASK
    // ======================================

    if (req.method === "DELETE") {
      const { data, error } = await adminClient
        .from("tasks")
        .delete()
        .eq("id", taskId)
        .eq("user_id", userId)
        .select("id")
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        return res.status(404).json({
          error: "Task not found.",
        });
      }

      return res.status(200).json({
        success: true,
        message: "Task deleted successfully.",
      });
    }

  } catch (error) {
    console.error("Task API error:", error);

    return res.status(500).json({
      error: "Unable to process your request.",
    });
  }
}
