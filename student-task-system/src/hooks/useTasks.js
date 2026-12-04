import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import { supabase } from "../supabase";

async function readRecords(table, userId) {
  const records = [];
  const pageSize = 500;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .eq("user_id", userId)
      .order("id")
      .range(offset, offset + pageSize - 1);

    if (error) throw error;

    records.push(...data);

    if (data.length < pageSize) break;
  }

  return records;
}

export default function useTasks(userId) {
  const [tasks, setTasks] = useState([]);
  const [history, setHistory] = useState([]);
  const [subjects, setSubjects] = useState([]);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [realtimeStatus, setRealtimeStatus] =
    useState("CONNECTING");

  const requestId = useRef(0);
  const mutationLock = useRef(false);

  const refresh = useCallback(async () => {
    const current = ++requestId.current;

    try {
      const [taskData, historyData, subjectData] =
        await Promise.all([
          readRecords("tasks", userId),
          readRecords("task_completion_events", userId),
          readRecords("subjects", userId),
        ]);

      if (current !== requestId.current) return;

      taskData.sort(
        (a, b) => new Date(b.created_at) - new Date(a.created_at)
      );

      subjectData.sort(
        (a, b) => a.name.localeCompare(b.name)
      );

      setTasks(taskData);
      setHistory(historyData);
      setSubjects(subjectData);
      setError("");

    } catch (err) {
      if (current === requestId.current) {
        setError(err.message || "Unable to load workspace.");
      }
    } finally {
      if (current === requestId.current) {
        setLoading(false);
      }
    }
  }, [userId]);

  useEffect(() => {
    let channel;
    let disposed = false;
    let timer;

    void refresh();

    function handleChange() {
      if (disposed) return;

      clearTimeout(timer);

      timer = setTimeout(() => {
        if (!disposed) void refresh();
      }, 100);
    }

    async function connect() {
      try {
        await supabase.realtime.setAuth();

        if (disposed) return;

        channel = supabase
          .channel(`tasks:${userId}`, {
            config: { private: true },
          })
          .on(
            "broadcast",
            { event: "tasks_changed" },
            handleChange
          )
          .subscribe(status => {
            if (disposed) return;

            setRealtimeStatus(status);

            if (status === "SUBSCRIBED") {
              handleChange();
            }
          });

      } catch (err) {
        if (!disposed) {
          console.error(err);
          setRealtimeStatus("CHANNEL_ERROR");
        }
      }
    }

    void connect();

    window.addEventListener("focus", handleChange);
    window.addEventListener("online", handleChange);

    return () => {
      disposed = true;
      requestId.current += 1;

      clearTimeout(timer);

      window.removeEventListener("focus", handleChange);
      window.removeEventListener("online", handleChange);

      if (channel) {
        void supabase.removeChannel(channel);
      }
    };
  }, [userId, refresh]);

  async function request(resource, method, id, body) {
    if (mutationLock.current) return false;

    mutationLock.current = true;

    setBusy(true);
    setError("");

    try {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (sessionError) throw sessionError;

      if (!session || session.user.id !== userId) {
        throw new Error("Please log in again.");
      }

      const url = `/api/${resource}` +
        (id ? `?id=${encodeURIComponent(id)}` : "");

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: body ? JSON.stringify(body) : undefined,
      });

      const result = await response.json().catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.error || `Request failed (${response.status}).`
        );
      }

      await refresh();

      return true;

    } catch (err) {
      setError(err.message || "Something went wrong.");
      return false;

    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }

  return {
    tasks,
    history,
    subjects,
    loading,
    busy,
    error,
    realtimeStatus,
    refresh,

    createTask: (
      title,
      description = null,
      dueDate = null,
      subjectId = null
    ) => request("tasks", "POST", null, {
      title,
      description,
      due_date: dueDate,
      subject_id: subjectId,
    }),

    updateTask: (id, fields) =>
      request("tasks", "PATCH", id, fields),

    removeTask: id =>
      request("tasks", "DELETE", id),

    createSubject: (name, colour) =>
      request("subjects", "POST", null, { name, colour }),

    updateSubject: (id, fields) =>
      request("subjects", "PATCH", id, fields),

    removeSubject: id =>
      request("subjects", "DELETE", id),
  };
}
