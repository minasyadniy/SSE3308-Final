import { createServerClients } from "./supabase.js";

const methods = ["GET", "POST", "PATCH", "DELETE"];

const colours = [
  "lavender", "yellow", "mint", "pink", "blue"
];

function uuid(value) {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

function validDate(value) {
  if (value === null) return true;

  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value.startsWith("0000-")
  ) return false;

  const date = new Date(`${value}T00:00:00Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value;
}

function parseFields(table, body, creating) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Invalid request body.");
  }

  const allowed = table === "tasks"
    ? [
        "title", "description", "due_date",
        "subject_id", ...(creating ? [] : ["completed"])
      ]
    : ["name", "colour"];

  if (Object.keys(body).some(key => !allowed.includes(key))) {
    throw new Error("Invalid request fields.");
  }

  const fields = {};

  const nameKey = table === "tasks" ? "title" : "name";

  if (creating || Object.hasOwn(body, nameKey)) {
    const value = body[nameKey];

    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.trim().length > 100
    ) {
      throw new Error("Name must contain 1–100 characters.");
    }

    fields[nameKey] = value.trim();
  }

  if (Object.hasOwn(body, "description")) {
    if (
      body.description !== null &&
      (
        typeof body.description !== "string" ||
        body.description.length > 1000
      )
    ) {
      throw new Error("Description must not exceed 1000 characters.");
    }

    fields.description = body.description?.trim() || null;
  }

  if (Object.hasOwn(body, "due_date")) {
    if (!validDate(body.due_date)) {
      throw new Error("Invalid due date.");
    }

    fields.due_date = body.due_date;
  }

  if (Object.hasOwn(body, "subject_id")) {
    if (body.subject_id !== null && !uuid(body.subject_id)) {
      throw new Error("Invalid folder.");
    }

    fields.subject_id = body.subject_id;
  }

  if (Object.hasOwn(body, "completed")) {
    if (typeof body.completed !== "boolean") {
      throw new Error("Invalid completion status.");
    }

    fields.completed = body.completed;
  }

  if (Object.hasOwn(body, "colour")) {
    if (!colours.includes(body.colour)) {
      throw new Error("Invalid folder colour.");
    }

    fields.colour = body.colour;
  }

  if (!Object.keys(fields).length) {
    throw new Error("No changes provided.");
  }

  return fields;
}

export function resourceHandler(table) {
  return async function handler(req, res) {
    res.setHeader("Cache-Control", "no-store");

    if (!methods.includes(req.method)) {
      res.setHeader("Allow", methods.join(", "));
      return res.status(405).json({ error: "Method not allowed." });
    }

    const authorization = req.headers.authorization;

    if (
      typeof authorization !== "string" ||
      !authorization.startsWith("Bearer ")
    ) {
      return res.status(401).json({ error: "Please log in first." });
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return res.status(401).json({ error: "Missing access token." });
    }

    try {
      const { authClient, adminClient } = createServerClients();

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
      const id = req.query.id;
      const recordKey = table === "tasks" ? "task" : "subject";

      if (req.method === "GET") {
        const { data, error } = await adminClient
          .from(table)
          .select("*")
          .eq("user_id", userId)
          .order("created_at", { ascending: false });

        if (error) throw error;

        return res.status(200).json({
          success: true,
          [table]: data,
        });
      }

      if (
        ["PATCH", "DELETE"].includes(req.method) &&
        !uuid(id)
      ) {
        return res.status(400).json({ error: "Invalid record ID." });
      }

      let fields;

      if (["POST", "PATCH"].includes(req.method)) {
        try {
          fields = parseFields(
            table,
            req.body,
            req.method === "POST"
          );
        } catch (error) {
          return res.status(400).json({ error: error.message });
        }

        // Verify ownership of any assigned folder.
        if (table === "tasks" && fields.subject_id) {
          const { data: folder, error } = await adminClient
            .from("subjects")
            .select("id")
            .eq("id", fields.subject_id)
            .eq("user_id", userId)
            .maybeSingle();

          if (error) throw error;

          if (!folder) {
            return res.status(400).json({
              error: "Folder not available.",
            });
          }
        }
      }

      if (req.method === "POST") {
        const { data, error } = await adminClient
          .from(table)
          .insert({
            ...fields,
            user_id: userId,
          })
          .select()
          .single();

        if (error) throw error;

        return res.status(201).json({
          success: true,
          [recordKey]: data,
        });
      }

      if (req.method === "PATCH") {
        const { data, error } = await adminClient
          .from(table)
          .update(fields)
          .eq("id", id)
          .eq("user_id", userId)
          .select()
          .maybeSingle();

        if (error) throw error;

        if (!data) {
          return res.status(404).json({ error: "Record not found." });
        }

        return res.status(200).json({
          success: true,
          [recordKey]: data,
        });
      }

      if (req.method === "DELETE") {
        const { data, error } = await adminClient
          .from(table)
          .delete()
          .eq("id", id)
          .eq("user_id", userId)
          .select("id")
          .maybeSingle();

        if (error) throw error;

        if (!data) {
          return res.status(404).json({ error: "Record not found." });
        }

        return res.status(200).json({ success: true });
      }

    } catch (error) {
      console.error("Resource API error:", error);

      if (error.code === "23503") {
        return res.status(400).json({
          error: "The selected folder is no longer available.",
        });
      }

      return res.status(500).json({
        error: "Unable to process your request.",
      });
    }
  };
}
