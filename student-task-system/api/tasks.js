
import { createServerClients } from "../server/supabase.js";

const allowedMethods = ["GET", "POST", "PATCH", "DELETE"];

function validTitle(title) {
  return (
    typeof title === "string" &&
    title.trim().length >= 1 &&
    title.trim().length <= 100
  );
}

function validDescription(value) {
  return (
    value === null ||
    (
      typeof value === "string" &&
      value.length <= 1000
    )
  );
}

function validDueDate(value) {
  if (value === null) return true;

  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith("0000-")
  ) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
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

// Validate and normalize task fields.
function parseTaskFields(body, creating = false) {
  const allowedFields = creating
    ? ["title", "description", "due_date"]
    : ["title", "description", "due_date", "completed"];

  if (
    !validBody(body) ||
    Object.keys(body).some(
      (key) => !allowedFields.includes(key)
    )
  ) {
    throw new Error("Invalid task fields.");
  }

  const fields = {};

  if (creating || Object.hasOwn(body, "title")) {
    if (!validTitle(body.title)) {
      throw new Error(
        "Task title must contain 1–100 characters."
      );
    }

    fields.title = body.title.trim();
  }

  if (Object.hasOwn(body, "description")) {
    if (!validDescription(body.description)) {
      throw new Error(
        "Description must contain at most 1000 characters."
      );
    }

    fields.description =
      body.description?.trim() || null;
  }

  if (Object.hasOwn(body, "due_date")) {
    if (!validDueDate(body.due_date)) {
      throw new Error("Invalid due date.");
    }

    fields.due_date = body.due_date;
  }

  if (Object.hasOwn(body, "completed")) {
    if (typeof body.completed !== "boolean") {
      throw new Error("Invalid completion status.");
    }

    fields.completed = body.completed;
  }

  if (Object.keys(fields).length === 0) {
    throw new Error("No valid fields provided.");
  }

  return fields;
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");

  if (!allowedMethods.includes(req.method)) {
    res.setHeader("Allow", allowedMethods.join(", "));

    return res.status(405).json({
      error: "Method not allowed.",
    });
  }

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
    const { authClient, adminClient } =
      createServerClients();

    // Verify authenticated user.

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

    // READ TASKS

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

    // CREATE TASK

    if (req.method === "POST") {
      let fields;

      try {
        fields = parseTaskFields(req.body, true);
      } catch (error) {
        return res.status(400).json({
          error: error.message,
        });
      }

      const { data, error } = await adminClient
        .from("tasks")
        .insert({
          ...fields,
          user_id: userId,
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

    // VALIDATE TASK ID

    const taskId = req.query.id;

    if (!validUUID(taskId)) {
      return res.status(400).json({
        error: "Invalid task ID.",
      });
    }

    // UPDATE TASK

    if (req.method === "PATCH") {
      let fields;

      try {
        fields = parseTaskFields(req.body);
      } catch (error) {
        return res.status(400).json({
          error: error.message,
        });
      }

      const { data, error } = await adminClient
        .from("tasks")
        .update(fields)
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

    // DELETE TASK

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
