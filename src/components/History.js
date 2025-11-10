import React, { useEffect, useState } from "react";

const HISTORY_KEY = "ft_log_history";

const loadHistory = () => {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
};

const saveHistory = (arr) => {
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(arr));
  } catch (e) {}
};

// Create a canonical string key for a log to detect duplicates
const canonicalize = (log) => {
  try {
    const type = log?.type ?? "";
    const ts = log?.timestamp ?? ""; // many duplicates share timestamp
    const exercise = (log?.exercise ?? "").toString().trim();
    const duration = (log?.exerciseDuration ?? "").toString().trim();
    const meal = (log?.meal ?? "").toString().trim();
    const mealTime = (log?.mealTime ?? "").toString().trim();
    const cIn = (log?.caloriesIntake ?? "").toString().trim();
    const cOut = (log?.caloriesBurnt ?? "").toString().trim();
    // For BMI, normalize value like "BMI: 15" -> "15"
    const bmi = (
      log?.value != null ? String(log.value).replace(/^BMI:\s*/, "") : ""
    )
      .toString()
      .trim();
    return [type, ts, exercise, duration, meal, mealTime, cIn, cOut, bmi].join(
      "|"
    );
  } catch (e) {
    return JSON.stringify(log ?? {});
  }
};

const dedupe = (list) => {
  const seen = new Set();
  const out = [];
  for (const item of Array.isArray(list) ? list : []) {
    const key = canonicalize(item);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
};

function History() {
  const [logs, setLogs] = useState(() => dedupe(loadHistory()));
  const [selected, setSelected] = useState(new Set());
  const [selectAll, setSelectAll] = useState(false);

  useEffect(() => {
    const onAddLog = (e) => setLogs(dedupe(loadHistory()));
    const onLogsDeleted = (e) => setLogs(dedupe(loadHistory()));
    window.addEventListener("addLog", onAddLog);
    window.addEventListener("logsDeleted", onLogsDeleted);
    return () => {
      window.removeEventListener("addLog", onAddLog);
      window.removeEventListener("logsDeleted", onLogsDeleted);
    };
  }, []);

  useEffect(() => {
    // persist when logs change
    // ensure persisted storage is de-duplicated as well
    const unique = dedupe(logs);
    if (unique.length !== logs.length) {
      setLogs(unique); // update state to the unique set (triggers this effect once more)
      saveHistory(unique);
    } else {
      saveHistory(logs);
    }
  }, [logs]);

  const toggleSelect = (index) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      setSelectAll(next.size === logs.length && logs.length > 0);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectAll) {
      setSelected(new Set());
      setSelectAll(false);
    } else {
      setSelected(new Set(logs.map((_, i) => i)));
      setSelectAll(true);
    }
  };

  const deleteSelected = () => {
    if (selected.size === 0) return;
    if (!window.confirm(`Delete ${selected.size} selected item(s)?`)) return;
    const toRemove = new Set(selected);
    const remaining = logs.filter((_, i) => !toRemove.has(i));
    const deleted = logs.filter((_, i) => toRemove.has(i));
    // persist changes immediately so other components/readers see the update
    saveHistory(remaining);
    setLogs(remaining);
    setSelected(new Set());
    setSelectAll(false);
    try {
      window.dispatchEvent(
        new CustomEvent("logsDeleted", { detail: { deleted } })
      );
    } catch (err) {}
  };

  const deleteSingle = (index) => {
    if (!window.confirm("Delete this log entry?")) return;
    const remaining = logs.filter((_, i) => i !== index);
    const deleted = [logs[index]];
    // persist change immediately
    saveHistory(remaining);
    setLogs(remaining);
    setSelected((prev) => {
      const next = new Set(Array.from(prev).filter((i) => i !== index));
      setSelectAll(next.size === remaining.length && remaining.length > 0);
      return next;
    });
    try {
      window.dispatchEvent(
        new CustomEvent("logsDeleted", { detail: { deleted } })
      );
    } catch (err) {}
  };

  const buildLabel = (log, i) => {
    try {
      if (log.type === "exercise") {
        return `${log.exercise || "Exercise"} for ${
          log.exerciseDuration || "?"
        } mins`;
      } else if (log.type === "meal") {
        return `${log.meal || "Meal"}${
          log.mealTime ? ` at ${log.mealTime}` : ""
        }`;
      } else if (log.type === "bmi") {
        const v = log.value ? String(log.value).replace("BMI: ", "") : "BMI";
        return `BMI: ${v}`;
      }
      return log.value || `Log ${i + 1}`;
    } catch (e) {
      return `Log ${i + 1}`;
    }
  };

  // One-time cleanup: remove noisy test entries shown in screenshots.
  useEffect(() => {
    const CLEANUP_FLAG = "ft_log_history_cleanup_v1";
    if (localStorage.getItem(CLEANUP_FLAG)) return;
    try {
      const raw = localStorage.getItem(HISTORY_KEY);
      if (!raw) return;
      const arr = JSON.parse(raw);
      const substrings = [
        "run for",
        "walk for",
        "rt for",
        "ty at",
        "hu for",
        "rrrr for",
        "rr for",
        "rrr for",
      ].map((s) => s.toLowerCase());

      const removed = [];
      const remaining = arr.filter((log, i) => {
        let lbl = "";
        try {
          if (log.type === "exercise") {
            lbl = `${log.exercise || "Exercise"} for ${
              log.exerciseDuration || "?"
            } mins`;
          } else if (log.type === "meal") {
            lbl = `${log.meal || "Meal"}${
              log.mealTime ? ` at ${log.mealTime}` : ""
            }`;
          } else if (log.type === "bmi") {
            const v = log.value
              ? String(log.value).replace("BMI: ", "")
              : "BMI";
            lbl = `BMI: ${v}`;
          } else {
            lbl = log.value || "";
          }
        } catch (e) {
          lbl = log.value || "";
        }
        const lower = String(lbl).toLowerCase();
        const match = substrings.some((sub) => lower.includes(sub));
        if (match) {
          removed.push({ index: i, label: lbl, item: log });
          return false;
        }
        return true;
      });

      if (removed.length > 0) {
        saveHistory(remaining);
        setLogs(remaining);
        try {
          window.dispatchEvent(
            new CustomEvent("logsDeleted", { detail: { deleted: removed } })
          );
        } catch (e) {}
      }
      localStorage.setItem(CLEANUP_FLAG, "1");
    } catch (e) {
      // ignore
    }
  }, []);

  return (
    <div style={{ padding: 20 }}>
      <div
        style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "center", // center the inner content horizontally
        }}
      >
        <div style={{ flex: "0 1 900px", maxWidth: 900, width: "100%" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              width: "100%",
            }}
          >
            <h2
              style={{
                textAlign: "center",
                color: "var(--heading)",
                margin: 0,
                marginLeft: 400,
                marginTop: 20,
                color: "#1e40af",
              }}
            >
              Logged Data
            </h2>
          </div>

          <div
            style={{
              marginTop: 20,
              marginLeft: 450,
              display: "flex",
              gap: 8,
              justifyContent: "center",
              width: "100%",
            }}
          >
            <button onClick={handleSelectAll}>
              {selectAll ? "Unselect All" : "Select All"}
            </button>
            <button
              onClick={deleteSelected}
              disabled={selected.size === 0}
              style={{ marginLeft: 8 }}
            >
              Delete Selected
            </button>
          </div>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: 16,
          marginTop: 16,
          alignItems: "center", // center each log row horizontally
        }}
      >
        {logs.length === 0 && <p>No logged data yet.</p>}

        {logs.map((log, idx) => (
          <div
            id={`log-${idx}`}
            key={idx}
            style={{
              display: "flex",
              gap: 12,
              alignItems: "flex-start",
              width: "100%",
               // constrain each row and center it
            }}
          >
            {/* data box */}
            <div
              style={{
                background: "var(--panel-bg)",
                padding: 16,
                borderRadius: 8,
                flex: 1,
                marginLeft: 390,
              }}
            >
              <p>
                <strong>Timestamp:</strong> {log.timestamp}
              </p>
              {log.type === "exercise" && (
                <>
                  <p>
                    <strong>Exercise Type:</strong> {log.exercise}
                  </p>
                  <p>
                    <strong>Exercise Duration:</strong> {log.exerciseDuration}{" "}
                    mins
                  </p>
                  <p>
                    <strong>Calories Burnt:</strong> {log.caloriesBurnt} kcal
                  </p>
                </>
              )}
              {log.type === "meal" && (
                <>
                  <p>
                    <strong>Meal Type:</strong> {log.meal}
                  </p>
                  <p>
                    <strong>Meal Time:</strong> {log.mealTime}
                  </p>
                  <p>
                    <strong>Calories Intake:</strong> {log.caloriesIntake} kcal
                  </p>
                </>
              )}
              {log.type === "bmi" && (
                <p>
                  <strong>BMI:</strong>{" "}
                  {log.value ? String(log.value).replace("BMI: ", "") : "-"}
                </p>
              )}
            </div>

            {/* controls to the right of the data, displayed side-by-side */}
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                gap: 8,
                marginTop: 30,
                marginLeft: 200,
              }}
            >
              <input
                type="checkbox"
                checked={selected.has(idx)}
                onChange={() => toggleSelect(idx)}
                aria-label={`Select log ${idx + 1}`}
                style={{ width: 18, height: 18 }}
              />
              <button
                type="button"
                onClick={() => deleteSingle(idx)}
                aria-label={`Delete log ${idx + 1}`}
                style={{
                  background: "var(--danger, #ef4444)",
                  color: "#fff",
                  border: "none",
                  padding: "6px 10px",
                  borderRadius: 6,
                  cursor: "pointer",
                  boxShadow: "0 2px 6px rgba(0,0,0,0.12)",
                  zIndex: 20,
                  fontWeight: 600,
                  display: "inline-block",
                }}
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default History;
