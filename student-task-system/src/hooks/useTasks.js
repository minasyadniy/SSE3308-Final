
import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import { supabase } from "../supabase";

// Read records in batches to avoid Supabase's row limit.
async function readRecords(table, columns, userId) {
  const records = [];
  const pageSize = 500;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from(table)
      .select(columns)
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

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  
  const [realtimeStatus, setRealtimeStatus] =
      useState("CONNECTING");

  const requestId = useRef(0);
  const mutationLock = useRef(false);

  // ========================================
  // 1. READ TASKS AND COMPLETION HISTORY
  // ========================================

  const refresh = useCallback(async () => {
    const currentRequest = ++requestId.current;

    try {
      const [taskRecords, completionRecords] =
        await Promise.all([
          readRecords(
            "tasks",
            "*",
            userId
          ),

          readRecords(
            "task_completion_events",
            "id, task_id, completed_at",
            userId
          ),
        ]);

      if (currentRequest !== requestId.current) {
        return;
      }

      taskRecords.sort(
        (a, b) =>
          new Date(b.created_at) -
          new Date(a.created_at)
      );

      setTasks(taskRecords);
      setHistory(completionRecords);
      setError("");

    } catch (err) {
      if (currentRequest === requestId.current) {
        setError(
          err.message || "Unable to load tasks."
        );
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, [userId]);

  
useEffect(() => {
  let channel = null;
  let disposed = false;
  let refreshTimer = null;

  // Initial database fetch
  void refresh();

  // Combine closely spaced database notifications
  function handleChange() {
    if (disposed) return;

    clearTimeout(refreshTimer);

    refreshTimer = setTimeout(() => {
      if (!disposed) {
        void refresh();
      }
    }, 100);
  }

  async function connectRealtime() {
    try {
      // Use the current authenticated session
      await supabase.realtime.setAuth();

      if (disposed) return;

      channel = supabase
        .channel(`tasks:${userId}`, {
          config: {
            private: true,
          },
        })

        .on(
          "broadcast",
          {
            event: "tasks_changed",
          },
          () => {
            console.log("Task change received.");
            handleChange();
          }
        )


        .subscribe((status, err) => {
          if (disposed) return;
          setRealtimeStatus(status);

          console.log("Realtime status:", status);

          if (status === "SUBSCRIBED") {
            console.log("TaskBloom Realtime connected.");

            // Catch any changes missed while connecting
            handleChange();
          }

          if (
            status === "CHANNEL_ERROR" ||
            status === "TIMED_OUT"
          ) {
            console.warn("Realtime connection issue:", err);
          }
        });

    } catch (err) {
      if (!disposed) {
         setRealtimeStatus("CHANNEL_ERROR");
        console.error("Realtime setup failed:", err);
      }
    }
  }

  void connectRealtime();

  // Refresh when returning to the browser
  window.addEventListener("focus", handleChange);
  window.addEventListener("online", handleChange);

  // Cleanup on logout or component unmount
  return () => {
    disposed = true;

    clearTimeout(refreshTimer);

    requestId.current += 1;

    window.removeEventListener("focus", handleChange);
    window.removeEventListener("online", handleChange);

    if (channel) {
      void supabase.removeChannel(channel);
    }
  };
}, [userId, refresh]);


  // ========================================
  // 2. AUTHENTICATED API REQUEST
  // ========================================

  async function request(method, id, body) {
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
        throw new Error(
          "Your session has expired. Please log in again."
        );
      }

      const url = id
        ? `/api/tasks?id=${encodeURIComponent(id)}`
        : "/api/tasks";

      const response = await fetch(url, {
        method,

        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },

        body: body
          ? JSON.stringify(body)
          : undefined,
      });

      const result = await response
        .json()
        .catch(() => null);

      if (!response.ok || !result?.success) {
        throw new Error(
          result?.error ||
          `Request failed (${response.status}).`
        );
      }

      // Reload from the database after a successful write.
      await refresh();

      return true;

    } catch (err) {
      setError(
        err.message || "Something went wrong."
      );

      return false;

    } finally {
      mutationLock.current = false;
      setBusy(false);
    }
  }

  // ========================================
  // 3. CREATE TASK
  // ========================================

  function createTask(
  title,
  description = null,
  dueDate = null
) {
  return request("POST", null, {
    title,
    description,
    due_date: dueDate,
  });
}

  // ========================================
  // 4. UPDATE TASK
  // ========================================

  function updateTask(id, updates) {
    return request("PATCH", id, updates);
  }

  // ========================================
  // 5. DELETE TASK
  // ========================================

  function removeTask(id) {
    return request("DELETE", id);
  }

  return {
    tasks,
    history,
    loading,
    busy,
    error,
    realtimeStatus,
    refresh,
    createTask,
    updateTask,
    removeTask,
  };
}
