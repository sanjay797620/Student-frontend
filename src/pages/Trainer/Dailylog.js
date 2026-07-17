import React, { useEffect, useState, useCallback } from "react";
import TrainerSidebar from "../../components/TrainerSidebar";
import Navbar from "../../components/TrainerNavbar";
import BackButton from "../../components/BackButton";
import API from "../../services/api";
import "../../styles/TrainerAll.css";

const BATCHES = ["Morning", "Evening"];
const STATUS_OPTIONS = ["draft", "submitted", "approved"];

function unwrap(res) {
  return res?.data?.data !== undefined ? res.data.data : res?.data;
}

function getErrorMessage(err, fallback) {
  return err?.response?.data?.message || fallback;
}

const todayDateString = () => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

const emptyForm = {
  studentId: "",
  topicCompleted: "",
  topicsCoveredExtra: "",
  startTime: "",
  endTime: "",
  studentsPresent: "",
  remarks: "",
  status: "submitted",
};

export default function DailyLog() {
  const [myTrainerId, setMyTrainerId] = useState(null);
  const [batch, setBatch] = useState("");
  const [students, setStudents] = useState([]);
  const [logs, setLogs] = useState([]);

  const [form, setForm] = useState(emptyForm);
  const [editingLogId, setEditingLogId] = useState(null);

  const [loadingContext, setLoadingContext] = useState(true);
  const [loadingStudents, setLoadingStudents] = useState(false);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const today = todayDateString();
  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const fetchTrainerContext = useCallback(async () => {
    try {
      setLoadingContext(true);
      setError("");

      const profileRes = await API.get("/auth/profile");
      const myUserId = profileRes.data?.data?._id || profileRes.data?._id;

      const trainersRes = await API.get("/trainers");
      const allTrainers = unwrap(trainersRes) || [];
      const myTrainer = allTrainers.find(
        (t) => String(t.user?._id) === String(myUserId)
      );

      if (!myTrainer) {
        setError("Trainer profile not found for this account.");
        return;
      }

      setMyTrainerId(myTrainer._id);
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't load your profile. Try again."));
    } finally {
      setLoadingContext(false);
    }
  }, []);

  useEffect(() => {
    fetchTrainerContext();
  }, [fetchTrainerContext]);

  const fetchLogs = useCallback(async () => {
    if (!myTrainerId) return;
    setLoadingLogs(true);
    try {
      const res = await API.get(
        `/trainerlogs?trainerId=${myTrainerId}&date=${today}`
      );
      setLogs(unwrap(res) || []);
    } catch (err) {
      setLogs([]);
    } finally {
      setLoadingLogs(false);
    }
  }, [myTrainerId, today]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  useEffect(() => {
    if (!batch) {
      setStudents([]);
      resetForm();
      return;
    }

    const loadBatchStudents = async () => {
      setLoadingStudents(true);
      setError("");
      setSuccessMsg("");
      try {
        const res = await API.get(`/students?batch=${encodeURIComponent(batch)}`);
        setStudents(unwrap(res) || []);
      } catch (err) {
        setError(getErrorMessage(err, "Couldn't load students for this batch. Try again."));
        setStudents([]);
      } finally {
        setLoadingStudents(false);
      }
    };

    loadBatchStudents();
  }, [batch]);

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const resetForm = () => {
    setForm(emptyForm);
    setEditingLogId(null);
  };

  const startEdit = (log) => {
    setEditingLogId(log._id);
    setForm({
      studentId: "",
      topicCompleted: log.sessionTopic || "",
      topicsCoveredExtra: (log.topicsCovered || [])
        .filter((t) => t !== log.sessionTopic)
        .join(", "),
      startTime: log.startTime || "",
      endTime: log.endTime || "",
      studentsPresent:
        log.studentsPresent !== undefined ? String(log.studentsPresent) : "",
      remarks: log.remarks || "",
      status: log.status || "submitted",
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");

    if (!batch) {
      setError("Please select a batch.");
      return;
    }
    if (!editingLogId && !form.studentId) {
      setError("Please select a student.");
      return;
    }
    if (!form.topicCompleted.trim()) {
      setError("Please fill the session topic.");
      return;
    }
    if (!form.startTime || !form.endTime) {
      setError("Please fill start and end time.");
      return;
    }
    if (form.studentsPresent === "" || Number(form.studentsPresent) < 0) {
      setError("Please fill a valid students present count.");
      return;
    }

    const extraTopics = form.topicsCoveredExtra
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      trainer: myTrainerId,
      batch,
      date: today,
      topicCompleted: form.topicCompleted,
      topicsCovered: [form.topicCompleted, ...extraTopics],
      startTime: form.startTime,
      endTime: form.endTime,
      studentsPresent: Number(form.studentsPresent),
      remarks: form.remarks,
      status: form.status,
    };

    if (!editingLogId) {
      payload.student = form.studentId;
    }

    try {
      setSaving(true);

      if (editingLogId) {
        const res = await API.put(`/trainerlogs/${editingLogId}`, payload);
        const updated = unwrap(res);
        setLogs((prev) =>
          prev.map((l) => (l._id === editingLogId ? updated : l))
        );
        setSuccessMsg("Log updated successfully.");
      } else {
        const res = await API.post("/trainerlogs", payload);
        const created = unwrap(res);
        setLogs((prev) => [created, ...prev]);
        setSuccessMsg("Log saved successfully.");
      }

      resetForm();
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't save the log. Try again."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="layout">
      <TrainerSidebar />

      <div className="main">
        <Navbar />

        <div className="attendance-page">
          <div className="task-page-header">
            <div className="task-title-row">
              <BackButton />
              <div>
                <h2>Daily Log</h2>
                <p className="task-page-subtitle">{todayLabel}</p>
              </div>
            </div>
          </div>

          {error && (
            <div className="alert-banner" role="alert">
              {error}
            </div>
          )}
          {successMsg && (
            <div className="alert-banner alert-success" role="status">
              {successMsg}
            </div>
          )}

          <div className="card">
            <div className="form-grid">
              <div className="field">
                <label className="field-label">Date</label>
                <input type="date" value={today} className="input" readOnly />
              </div>

              <div className="field">
                <label className="field-label">Batch</label>
                <select
                  className="input"
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  disabled={loadingContext}
                >
                  <option value="">Select batch</option>
                  {BATCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {batch && (
            <div className="card">
              <h3 style={{ marginBottom: 12 }}>
                {editingLogId ? "Edit Session Log" : "Fill Today's Session Log"}
              </h3>

              {loadingStudents ? (
                <p className="table-empty">Loading students…</p>
              ) : (
                <form onSubmit={handleSubmit} className="log-form">
                  {!editingLogId && (
                    <div className="log-form-row">
                      <label>Student</label>
                      <select
                        value={form.studentId}
                        onChange={handleChange("studentId")}
                      >
                        <option value="">-- Select student --</option>
                        {students.map((s) => (
                          <option key={s._id} value={s._id}>
                            {s.user?.name || "-"}
                          </option>
                        ))}
                      </select>
                      {students.length === 0 && (
                        <p className="table-empty">No students found in this batch.</p>
                      )}
                    </div>
                  )}

                  <div className="log-form-row">
                    <label>Session Topic</label>
                    <input
                      type="text"
                      placeholder="e.g. SQL INNER JOIN"
                      value={form.topicCompleted}
                      onChange={handleChange("topicCompleted")}
                    />
                  </div>

                  <div className="log-form-row">
                    <label>Additional Topics (comma separated, optional)</label>
                    <input
                      type="text"
                      placeholder="e.g. Subqueries, Aliases"
                      value={form.topicsCoveredExtra}
                      onChange={handleChange("topicsCoveredExtra")}
                    />
                  </div>

                  <div className="log-form-row-inline">
                    <div className="log-form-row">
                      <label>Start Time</label>
                      <input
                        type="time"
                        value={form.startTime}
                        onChange={handleChange("startTime")}
                      />
                    </div>
                    <div className="log-form-row">
                      <label>End Time</label>
                      <input
                        type="time"
                        value={form.endTime}
                        onChange={handleChange("endTime")}
                      />
                    </div>
                  </div>

                  <div className="log-form-row">
                    <label>Students Present</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="e.g. 12"
                      value={form.studentsPresent}
                      onChange={handleChange("studentsPresent")}
                    />
                  </div>

                  <div className="log-form-row">
                    <label>Remarks</label>
                    <textarea
                      rows={3}
                      placeholder="Any notes about the session"
                      value={form.remarks}
                      onChange={handleChange("remarks")}
                    />
                  </div>

                  <div className="log-form-row">
                    <label>Status</label>
                    <select value={form.status} onChange={handleChange("status")}>
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="log-form-actions">
                    <button type="submit" className="btn-primary" disabled={saving}>
                      {saving ? "Saving…" : editingLogId ? "Update Log" : "Save Log"}
                    </button>
                    {editingLogId && (
                      <button
                        type="button"
                        className="btn-secondary"
                        onClick={resetForm}
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </form>
              )}
            </div>
          )}

          <div className="card">
            <h3>Today's Session Logs</h3>
            <table className="trainer-table">
              <thead>
                <tr>
                  <th>Batch</th>
                  <th>Topic</th>
                  <th>Time</th>
                  <th>Present</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {loadingLogs ? (
                  <tr>
                    <td colSpan="6" className="table-empty">
                      Loading records…
                    </td>
                  </tr>
                ) : logs.length > 0 ? (
                  logs.map((l) => (
                    <tr key={l._id}>
                      <td>{l.batch?.batchName || l.batch || "-"}</td>
                      <td>{l.sessionTopic || "-"}</td>
                      <td>
                        {l.startTime} - {l.endTime}
                      </td>
                      <td>{l.studentsPresent ?? "-"}</td>
                      <td>
                        <span
                          className={`badge ${
                            l.status === "approved"
                              ? "green"
                              : l.status === "submitted"
                              ? "amber"
                              : "red"
                          }`}
                        >
                          {l.status}
                        </span>
                      </td>
                      <td>
                        <button className="btn-link" onClick={() => startEdit(l)}>
                          Edit
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="table-empty">
                      No logs filled yet today — select a batch above and submit.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}