import React, { useEffect, useMemo, useState, useCallback } from "react";
import API from "../../services/api";
import TrainerSidebar from "../../components/TrainerSidebar";
import Navbar from "../../components/TrainerNavbar";
import BackButton from "../../components/BackButton";
import "../../styles/TrainerAll.css";

function unwrap(res) {
  return res?.data?.data !== undefined ? res.data.data : res?.data;
}

function getErrorMessage(err, fallback) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.errors?.join(", ") ||
    fallback
  );
}

const COLUMNS = [
  { key: "pending", label: "Pending", badgeClass: "badge grey" },
  { key: "submitted", label: "Submitted", badgeClass: "badge amber" },
  { key: "completed", label: "Completed", badgeClass: "badge green" },
];

export default function TaskBoard() {
  const [myTrainerId, setMyTrainerId] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [search, setSearch] = useState("");

  const [loadingContext, setLoadingContext] = useState(true);
  const [loadingTasks, setLoadingTasks] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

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

  const fetchTasks = useCallback(async () => {
    if (!myTrainerId) return;
    try {
      setLoadingTasks(true);
      const res = await API.get(`/tasks?trainerId=${myTrainerId}`);
      setTasks(unwrap(res) || []);
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't load tasks. Try again."));
    } finally {
      setLoadingTasks(false);
    }
  }, [myTrainerId]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const columnsData = useMemo(() => {
    const filtered = tasks.filter((t) => {
      if (!search.trim()) return true;
      const studentName = t.student?.user?.name || "";
      const q = search.toLowerCase();
      return (
        t.title?.toLowerCase().includes(q) ||
        studentName.toLowerCase().includes(q)
      );
    });

    const grouped = { pending: [], submitted: [], completed: [] };
    filtered.forEach((t) => {
      const status = (t.status || "pending").toLowerCase();
      if (grouped[status]) {
        grouped[status].push(t);
      } else {
        grouped.pending.push(t);
      }
    });

    Object.keys(grouped).forEach((key) => {
      grouped[key].sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    });

    return grouped;
  }, [tasks, search]);

  const updateStatus = async (task, newStatus) => {
    setError("");
    setSuccessMsg("");
    setUpdatingId(task._id);
    try {
      const res = await API.put(`/tasks/${task._id}`, { status: newStatus });
      const updated = unwrap(res);
      setTasks((prev) =>
        prev.map((t) => (t._id === task._id ? updated : t))
      );
      setSuccessMsg(`Task moved to ${newStatus}.`);
    } catch (err) {
      setError(getErrorMessage(err, "Couldn't update task status. Try again."));
    } finally {
      setUpdatingId(null);
    }
  };

  const isOverdue = (task) => {
    if (!task.dueDate) return false;
    const due = new Date(task.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    return due < today && task.status !== "completed";
  };

  const loading = loadingContext || loadingTasks;

  return (
    <div className="layout">
      <TrainerSidebar />

      <div className="main">
        <Navbar />

        <div className="task-page">
          <div className="task-page-header">
            <div className="task-title-row">
              <BackButton />
              <div>
                <h2>Task Board</h2>
                <p className="task-page-subtitle">
                  Track every assigned task through to completion.
                </p>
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

          <div className="task-list-header">
            <h3>Board</h3>
            <div className="task-list-controls">
              <input
                type="text"
                placeholder="Search by student or title"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input input-search"
              />
            </div>
          </div>

          {loading ? (
            <div className="card">
              <p className="table-empty">Loading tasks…</p>
            </div>
          ) : (
            <div className="task-board-columns">
              {COLUMNS.map((col) => (
                <div className="task-board-column" key={col.key}>
                  <div className="task-board-column-header">
                    <span>{col.label}</span>
                    <span className={col.badgeClass}>
                      {columnsData[col.key].length}
                    </span>
                  </div>

                  <div className="task-board-column-body">
                    {columnsData[col.key].length === 0 ? (
                      <p className="table-empty">No tasks here.</p>
                    ) : (
                      columnsData[col.key].map((task) => (
                        <div className="task-card" key={task._id}>
                          <div className="task-card-top">
                            <p className="task-card-title">{task.title}</p>
                            {isOverdue(task) && (
                              <span className="badge red">Overdue</span>
                            )}
                          </div>

                          <p className="task-card-student">
                            {task.student?.user?.name || "Whole batch"}
                          </p>

                          <p className="cell-muted" style={{ margin: "4px 0" }}>
                            {task.course?.courseName || "-"} · {task.batch || "-"}
                          </p>

                          <p className="cell-muted">
                            Due: {task.dueDate?.slice(0, 10) || "-"}
                          </p>

                          {task.description && (
                            <p className="task-card-desc">{task.description}</p>
                          )}

                          <div className="task-card-actions">
                            {col.key === "pending" && (
                              <button
                                type="button"
                                className="btn-ghost"
                                disabled={updatingId === task._id}
                                onClick={() => updateStatus(task, "submitted")}
                              >
                                Mark submitted
                              </button>
                            )}

                            {col.key === "submitted" && (
                              <>
                                <button
                                  type="button"
                                  className="btn-primary"
                                  disabled={updatingId === task._id}
                                  onClick={() => updateStatus(task, "completed")}
                                >
                                  Mark completed
                                </button>
                                <button
                                  type="button"
                                  className="btn-ghost"
                                  disabled={updatingId === task._id}
                                  onClick={() => updateStatus(task, "pending")}
                                >
                                  Back to pending
                                </button>
                              </>
                            )}

                            {col.key === "completed" && (
                              <button
                                type="button"
                                className="btn-ghost"
                                disabled={updatingId === task._id}
                                onClick={() => updateStatus(task, "pending")}
                              >
                                Reopen
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}