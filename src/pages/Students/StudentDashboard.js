import React, { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  BookOpen,
  ListTodo,
  CheckCircle2,
  MessageSquareText,
  RefreshCcw,
  ClipboardList,
  LogOut,
} from "lucide-react";
import API from "../../services/api";
import "../../styles/StudentDashboard.css";

function unwrap(res) {
  return res?.data?.data !== undefined ? res.data.data : res?.data;
}

function CircularProgress({ percentage }) {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const safePct = Math.min(100, Math.max(0, percentage ?? 0));
  const offset = circumference - (safePct / 100) * circumference;

  let tone = "good";
  if (safePct < 60) tone = "low";
  else if (safePct < 80) tone = "mid";

  return (
    <div className="attendance-ring">
      <svg viewBox="0 0 120 120">
        <circle className="ring-track" cx="60" cy="60" r={radius} />
        <circle
          className={`ring-fill ring-${tone}`}
          cx="60"
          cy="60"
          r={radius}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="ring-label">
        <span className="ring-value">{safePct}%</span>
        <span className="ring-caption">Attendance</span>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submittingId, setSubmittingId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      // 1. Resolve my own Student record
      const profileRes = await API.get("/auth/profile");
      const myUserId = profileRes.data?.data?._id || profileRes.data?._id;

      const studentsRes = await API.get("/students");
      const allStudents = unwrap(studentsRes) || [];
      const myStudent = allStudents.find(
        (s) => String(s.user?._id) === String(myUserId)
      );

      if (!myStudent) {
        setError("Student profile not found for this account.");
        setData(null);
        setTasks([]);
        return;
      }

      const myStudentId = myStudent._id;

      // 2. Fetch attendance, trainer logs, and tasks for this student
      const [attendanceRes, logsRes, tasksRes] = await Promise.all([
        API.get(`/attendance?studentId=${myStudentId}`),
        API.get(`/trainerlogs?studentId=${myStudentId}`),
        API.get(`/tasks?studentId=${myStudentId}`),
      ]);

      // Attendance %
      const attendanceRecords = unwrap(attendanceRes) || [];
      const presentCount = attendanceRecords.filter(
        (a) => a.status === "present"
      ).length;
      const attendancePercentage =
        attendanceRecords.length > 0
          ? Math.round((presentCount / attendanceRecords.length) * 100)
          : 0;

      // Topics completed (unique topics across trainer logs for my batch)
      const logs = unwrap(logsRes) || [];
      const topicSet = new Set();
      logs.forEach((log) => {
        (log.topicsCovered || []).forEach((t) => topicSet.add(t));
      });
      const topicsCompleted = topicSet.size;

      // Latest trainer remark
      const sortedLogs = [...logs].sort(
        (a, b) => new Date(b.date) - new Date(a.date)
      );
      const trainerRemarks = sortedLogs.find((l) => l.remarks)?.remarks || "";

      // Tasks
      const myTasks = unwrap(tasksRes) || [];
      const pendingTasks = myTasks.filter(
        (t) => t.status === "Pending" || t.status === "pending"
      ).length;
      const completedTasks = myTasks.filter(
        (t) => t.status === "Completed" || t.status === "completed"
      ).length;

      setData({
        courseName: myStudent.course?.courseName || "-",
        attendancePercentage,
        topicsCompleted,
        pendingTasks,
        completedTasks,
        trainerRemarks,
      });

      setTasks(
        myTasks.sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
      );
    } catch (err) {
      console.error(err);
      setError("Couldn't load your dashboard. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleTaskAction = async (taskId, newStatus) => {
    setSubmittingId(taskId);
    try {
      await API.put(`/tasks/${taskId}`, { status: newStatus });
      await loadDashboard();
    } catch (err) {
      console.error(err);
      setError(
        err.response?.data?.message || "Couldn't update the task. Try again."
      );
    } finally {
      setSubmittingId(null);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/");
  };

  return (
    <div className="student-dashboard">
      <div className="dashboard-header">
        <div>
          <h1>Student Dashboard</h1>
          <p className="dashboard-subtitle">
            Here's how your training is going so far.
          </p>
        </div>
        <div className="header-actions">
          <Link to="/student/profile" className="btn-refresh">
            My Profile
          </Link>
          <button
            className="btn-refresh"
            onClick={loadDashboard}
            disabled={loading}
          >
            <RefreshCcw size={15} className={loading ? "spin" : ""} />
            {loading ? "Refreshing…" : "Refresh"}
          </button>
          <button className="btn-logout" onClick={handleLogout}>
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </div>

      {error && (
        <div className="alert-banner" role="alert">
          {error}
        </div>
      )}

      {!loading && data?.courseName && (
        <p className="enrolled-course-line">
          Enrolled course: <strong>{data.courseName}</strong>
        </p>
      )}

      <div className="stat-grid">
        {/* Attendance */}
        <div className="stat-card attendance-card">
          {loading ? (
            <div className="skeleton-ring" />
          ) : (
            <CircularProgress percentage={data?.attendancePercentage} />
          )}
        </div>

        {/* Topics Completed */}
        <div className="stat-card">
          <div className="stat-icon icon-teal">
            <BookOpen size={22} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Topics Completed</span>
            {loading ? (
              <span className="skeleton-block skeleton-number" />
            ) : (
              <span className="stat-value">{data?.topicsCompleted ?? 0}</span>
            )}
          </div>
        </div>

        {/* Pending Tasks */}
        <div className="stat-card">
          <div className="stat-icon icon-amber">
            <ListTodo size={22} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Pending Tasks</span>
            {loading ? (
              <span className="skeleton-block skeleton-number" />
            ) : (
              <span className="stat-value value-amber">
                {data?.pendingTasks ?? 0}
              </span>
            )}
          </div>
        </div>

        {/* Completed Tasks */}
        <div className="stat-card">
          <div className="stat-icon icon-green">
            <CheckCircle2 size={22} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Completed Tasks</span>
            {loading ? (
              <span className="skeleton-block skeleton-number" />
            ) : (
              <span className="stat-value value-green">
                {data?.completedTasks ?? 0}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Trainer Remarks */}
      <div className="remarks-card">
        <div className="remarks-heading">
          <MessageSquareText size={18} />
          <h3>Trainer Remarks</h3>
        </div>
        {loading ? (
          <div className="skeleton-block skeleton-remarks" />
        ) : data?.trainerRemarks ? (
          <p className="remarks-text">{data.trainerRemarks}</p>
        ) : (
          <p className="remarks-empty">No remarks from your trainer yet.</p>
        )}
      </div>

      {/* My Tasks */}
      <div className="remarks-card">
        <div className="remarks-heading">
          <ClipboardList size={18} />
          <h3>My Tasks</h3>
        </div>

        {loading ? (
          <div className="skeleton-block skeleton-remarks" />
        ) : tasks.length > 0 ? (
          <div className="task-list">
            {tasks.map((t) => (
              <div key={t._id} className="task-row">
                <div className="task-row-main">
                  <p className="task-row-title">{t.title}</p>
                  {t.description && (
                    <p className="task-row-desc">{t.description}</p>
                  )}
                  <p className="task-row-meta">
                    Due: {t.deadline ? t.deadline.slice(0, 10) : "-"}
                    {t.course?.courseName ? ` · ${t.course.courseName}` : ""}
                  </p>
                </div>

                <div className="task-row-actions">
                  <span
                    className={`badge ${
                      t.status === "Completed"
                        ? "green"
                        : t.status === "Submitted"
                        ? "amber"
                        : "grey"
                    }`}
                  >
                    {t.status}
                  </span>

                  {t.status === "Pending" && (
                    <button
                      className="btn-refresh"
                      disabled={submittingId === t._id}
                      onClick={() => handleTaskAction(t._id, "submitted")}
                    >
                      {submittingId === t._id ? "Submitting…" : "Submit"}
                    </button>
                  )}

                  {t.status === "Submitted" && (
                    <button
                      className="btn-refresh"
                      disabled={submittingId === t._id}
                      onClick={() => handleTaskAction(t._id, "completed")}
                    >
                      {submittingId === t._id ? "Saving…" : "Mark Completed"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="remarks-empty">No tasks assigned to you yet.</p>
        )}
      </div>
    </div>
  );
}