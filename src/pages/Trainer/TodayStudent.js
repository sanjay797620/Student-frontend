import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { FaSearch, FaTimes } from "react-icons/fa";
import TrainerSidebar from "../../components/TrainerSidebar";
import Navbar from "../../components/TrainerNavbar";
import BackButton from "../../components/BackButton";
import API from "../../services/api";
import "../../styles/TrainerAll.css";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

const FILTERS = [
  { key: "all", label: "All" },
  { key: "present", label: "Present" },
  { key: "absent", label: "Absent" },
];

const todayDateString = () => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

export default function TodayStudents() {
  const [students, setStudents] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  const fetchStudents = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const profileRes = await API.get("/auth/profile");
      const myUserId = profileRes.data?.data?._id || profileRes.data?._id;

      const trainersRes = await API.get("/trainers");
      const allTrainers = trainersRes.data?.data || [];
      const myTrainer = allTrainers.find(
        (t) => String(t.user?._id) === String(myUserId)
      );

      if (!myTrainer) {
        setError("Trainer profile not found for this account.");
        setStudents([]);
        return;
      }

      const myTrainerId = myTrainer._id;

      const attendanceRes = await API.get(
        `/attendance?date=${todayDateString()}`
      );
      const allAttendance = attendanceRes.data?.data || [];

      const myRecords = allAttendance.filter(
        (a) => String(a.markedBy?._id) === String(myTrainerId)
      );

      const mapped = myRecords.map((a) => ({
        _id: a._id,
        studentId: a.student?._id,
        name: a.student?.user?.name || "-",
        course: a.student?.course?.courseName || "-",
        batch: a.batch || "-",
        status:
          String(a.status).charAt(0).toUpperCase() +
          String(a.status).slice(1),
      }));

      setStudents(mapped);
    } catch (err) {
      console.error(err);
      setError("Couldn't load today's students. Try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStudents();
  }, [fetchStudents]);

  const filteredStudents = useMemo(() => {
    return students.filter((s) => {
      const matchSearch = s.name
        .toLowerCase()
        .includes(search.trim().toLowerCase());
      const matchFilter =
        filter === "all" ? true : s.status.toLowerCase() === filter;
      return matchSearch && matchFilter;
    });
  }, [students, search, filter]);

  const counts = useMemo(() => {
    const present = students.filter(
      (s) => s.status.toLowerCase() === "present"
    ).length;
    const absent = students.filter(
      (s) => s.status.toLowerCase() === "absent"
    ).length;
    return { total: students.length, present, absent };
  }, [students]);

  return (
    <div className="layout">
      <TrainerSidebar />

      <div className="main">
        <Navbar />

        <div className="ts-header">
          <div className="ts-title-row">
            <BackButton />
            <div>
              <h2 className="page-title">Today's Students</h2>
              <p className="ts-subtitle">
                {new Date().toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>
            </div>
          </div>

          <button
            className="btn-primary"
            onClick={() => navigate("/trainer/take-attendance")}
          >
            + Take Attendance
          </button>
        </div>

        {error && (
          <div className="alert-banner" role="alert">
            {error}
          </div>
        )}

        <div className="ts-stats">
          <div className="ts-stat">
            <span className="ts-stat-dot total" />
            <div>
              <p className="ts-stat-label">Total</p>
              <p className="ts-stat-value">{counts.total}</p>
            </div>
          </div>
          <div className="ts-stat">
            <span className="ts-stat-dot present" />
            <div>
              <p className="ts-stat-label">Present</p>
              <p className="ts-stat-value">{counts.present}</p>
            </div>
          </div>
          <div className="ts-stat">
            <span className="ts-stat-dot absent" />
            <div>
              <p className="ts-stat-label">Absent</p>
              <p className="ts-stat-value">{counts.absent}</p>
            </div>
          </div>
        </div>

        <div className="ts-toolbar">
          <div className="ts-search">
            <FaSearch />
            <input
              type="text"
              placeholder="Search student by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {search && (
              <button className="ts-clear" onClick={() => setSearch("")} aria-label="Clear search">
                <FaTimes />
              </button>
            )}
          </div>

          <div className="ts-filter">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                className={`ts-filter-btn ${filter === f.key ? "active" : ""}`}
                onClick={() => setFilter(f.key)}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <table className="trainer-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Course</th>
                <th>Batch</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr className="empty-row">
                  <td colSpan="4">
                    <strong>Loading…</strong>
                  </td>
                </tr>
              ) : filteredStudents.length > 0 ? (
                filteredStudents.map((s) => (
                  <tr key={s._id}>
                    <td>
                      <div className="student-name">
                        <span className="student-avatar">{getInitials(s.name)}</span>
                        {s.name}
                      </div>
                    </td>
                    <td className="cell-muted">{s.course}</td>
                    <td className="cell-mono">{s.batch}</td>
                    <td>
                      <span className={`badge ${s.status === "Present" ? "green" : "red"}`}>
                        {s.status}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr className="empty-row">
                  <td colSpan="4">
                    <strong>No students found</strong>
                    {search || filter !== "all"
                      ? "Try a different search term or filter."
                      : "No students have been marked yet today."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}