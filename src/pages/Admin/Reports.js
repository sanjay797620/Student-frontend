import React, { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import BackButton from "../../components/BackButton";
import API from "../../services/api";
import "../../styles/Comman.css";
import "../../styles/Reports.css";

/* ============================================================
   There is no dedicated /reports API. This page instead fetches
   from the endpoints that already back the other admin pages —
   /students, /trainers, /counsellors, /courses — and joins them
   together client-side. If your field/endpoint names differ from
   the assumptions below, this is the only section that needs to
   change; everything downstream just consumes the resolved rows.
   ============================================================ */

const normalizeList = (payload, ...keys) => {
  if (Array.isArray(payload)) return payload;
  for (const key of keys) {
    if (Array.isArray(payload?.[key])) return payload[key];
  }
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.items)) return payload.items;
  console.warn("Unrecognized API response shape, defaulting to []:", payload);
  return [];
};

// Trainers / counsellors are commonly stored as { user: { name, email }, ... }
// (same shape used on the Manage Trainers page). Fall back to a flat .name.
const displayName = (person) => person?.user?.name || person?.name || person?.fullName || "";

const buildNameMap = (list) => {
  const map = {};
  list.forEach((p) => {
    if (p?._id) map[p._id] = displayName(p);
  });
  return map;
};

const buildCourseMap = (list) => {
  const map = {};
  list.forEach((c) => {
    if (c?._id) map[c._id] = c.courseName || c.name || "";
  });
  return map;
};

// A reference field might arrive as a populated object, a raw ID string,
// or not exist at all (falls back to a flat "*Name" field if present).
const resolveRef = (student, field, lookupMap) => {
  const ref = student[field];
  if (ref && typeof ref === "object") return displayName(ref) || ref.courseName || ref.name || "";
  if (ref && lookupMap[ref]) return lookupMap[ref];
  return student[`${field}Name`] || "";
};

const toNumber = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

// Attendance is NOT a field on the student — it's tracked as one record per
// student per day in a separate /attendance collection: { student, date,
// status: "present" | "absent", markedBy }. We fetch that collection and
// build a { studentId: [{date, status}] } map, then compute a percentage
// on the fly per student, re-filtered against whatever date range is active.
const attendanceStudentId = (rec) => rec.student?._id || rec.student;

const buildAttendanceMap = (records) => {
  const map = {};
  records.forEach((rec) => {
    const studentId = attendanceStudentId(rec);
    if (!studentId || !rec.date) return;
    if (!map[studentId]) map[studentId] = [];
    map[studentId].push({
      date: rec.date.slice(0, 10),
      status: (rec.status || "").toLowerCase(),
    });
  });
  return map;
};

// NOTE: no known data source for course "progress" was found on the student
// record either — this defaults to 0 until a real endpoint/field for it is
// identified. Performance below will read as "Poor" until that's wired up.
const getProgress = (s) => toNumber(s.progress ?? s.courseProgress ?? s.progressPercentage);

const derivePerformance = (s, progress) => {
  if (s.performance) return s.performance;
  if (progress >= 85) return "Excellent";
  if (progress >= 70) return "Good";
  if (progress >= 50) return "Average";
  return "Poor";
};

const getEnrollmentDate = (s) =>
  s.enrollmentDate?.slice?.(0, 10) || s.enrolledDate || s.createdAt?.slice?.(0, 10) || "";

/* ============================================================ */

const levelClass = (value) => {
  if (value >= 75) return "rpt-level-high";
  if (value >= 50) return "rpt-level-mid";
  return "rpt-level-low";
};

const performanceClass = (performance = "") => {
  const normalized = performance.toString().toLowerCase();
  if (normalized === "excellent") return "rpt-perf-badge rpt-perf-excellent";
  if (normalized === "good") return "rpt-perf-badge rpt-perf-good";
  if (normalized === "average") return "rpt-perf-badge rpt-perf-average";
  return "rpt-perf-badge rpt-perf-poor";
};

const DEFAULT_FILTERS = {
  startDate: "",
  endDate: "",
  course: "all",
  trainer: "all",
  counsellor: "all",
  student: "",
};

export default function Reports() {
  const [report, setReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [exporting, setExporting] = useState("");

  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [courseOptions, setCourseOptions] = useState([]);
  const [trainerOptions, setTrainerOptions] = useState([]);
  const [counsellorOptions, setCounsellorOptions] = useState([]);
  const [studentOptions, setStudentOptions] = useState([]);
  const [attendanceRecords, setAttendanceRecords] = useState([]);

  useEffect(() => {
    loadAndJoinData();
  }, []);

  const loadAndJoinData = async () => {
    setLoading(true);
    setLoadError("");
    try {
      // Fetch independently so one missing/failing endpoint (e.g. no
      // counsellors set up yet) doesn't take down the whole page.
      const [studentsRes, trainersRes, counsellorsRes, coursesRes, attendanceRes] =
        await Promise.allSettled([
          API.get("/students"),
          API.get("/trainers"),
          API.get("/counsellors"),
          API.get("/courses"),
          API.get("/attendance"),
        ]);

      const students =
        studentsRes.status === "fulfilled"
          ? normalizeList(studentsRes.value.data, "students")
          : [];
      const trainers =
        trainersRes.status === "fulfilled"
          ? normalizeList(trainersRes.value.data, "trainers")
          : [];
      const counsellors =
        counsellorsRes.status === "fulfilled"
          ? normalizeList(counsellorsRes.value.data, "counsellors")
          : [];
      const courses =
        coursesRes.status === "fulfilled" ? normalizeList(coursesRes.value.data, "courses") : [];
      const attendance =
        attendanceRes.status === "fulfilled"
          ? normalizeList(attendanceRes.value.data, "attendance")
          : [];

      if (studentsRes.status === "rejected") {
        console.error(studentsRes.reason);
        setLoadError("Couldn't load student data. Check your connection and try again.");
      }
      if (trainersRes.status === "rejected") console.warn("Trainers unavailable:", trainersRes.reason);
      if (counsellorsRes.status === "rejected") console.warn("Counsellors unavailable:", counsellorsRes.reason);
      if (coursesRes.status === "rejected") console.warn("Courses unavailable:", coursesRes.reason);
      if (attendanceRes.status === "rejected") console.warn("Attendance unavailable:", attendanceRes.reason);

      setAttendanceRecords(attendance);

      const trainersById = buildNameMap(trainers);
      const counsellorsById = buildNameMap(counsellors);
      const coursesById = buildCourseMap(courses);

      const rows = students.map((s) => {
        const progress = getProgress(s);
        return {
          _id: s._id,
          name: s.name || s.user?.name || s.fullName || "—",
          course: resolveRef(s, "course", coursesById) || "Unassigned",
          trainer: resolveRef(s, "trainer", trainersById),
          counsellor: resolveRef(s, "counsellor", counsellorsById),
          enrollmentDate: getEnrollmentDate(s),
          progress,
          performanceRaw: s.performance,
        };
      });

      setReport(rows);
      setCourseOptions([...new Set(rows.map((r) => r.course).filter(Boolean))].sort());
      setTrainerOptions([...new Set(rows.map((r) => r.trainer).filter(Boolean))].sort());
      setCounsellorOptions([...new Set(rows.map((r) => r.counsellor).filter(Boolean))].sort());
      setStudentOptions([...new Set(rows.map((r) => r.name).filter(Boolean))].sort());
    } catch (err) {
      console.error(err);
      setLoadError("Couldn't build the report. Check your connection and try again.");
      setReport([]);
    } finally {
      setLoading(false);
    }
  };

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => setFilters(DEFAULT_FILTERS);

  const hasActiveFilters =
    filters.startDate ||
    filters.endDate ||
    filters.course !== "all" ||
    filters.trainer !== "all" ||
    filters.counsellor !== "all" ||
    filters.student.trim();

  const attendanceByStudent = useMemo(
    () => buildAttendanceMap(attendanceRecords),
    [attendanceRecords]
  );

  // Recomputes a student's attendance % from their raw daily records,
  // restricted to the active date-range filter (or all records if none set).
  const computeAttendance = (studentId) => {
    const records = attendanceByStudent[studentId] || [];
    const inRange = records.filter((rec) => {
      if (filters.startDate && rec.date < filters.startDate) return false;
      if (filters.endDate && rec.date > filters.endDate) return false;
      return true;
    });
    if (!inRange.length) return { percent: 0, marked: false, lastDate: "" };
    const present = inRange.filter((rec) => rec.status === "present").length;
    const lastDate = inRange.reduce((max, rec) => (rec.date > max ? rec.date : max), "");
    return { percent: Math.round((present / inRange.length) * 100), marked: true, lastDate };
  };

  // All filtering happens client-side since the joined data already
  // lives in memory — no server round-trip needed per filter change.
  // Course/trainer/counsellor/student narrow which students appear; the
  // date range instead narrows which attendance records count toward %.
  const filteredReport = useMemo(() => {
    return report
      .filter((r) => {
        if (filters.course !== "all" && r.course !== filters.course) return false;
        if (filters.trainer !== "all" && (r.trainer || "") !== filters.trainer) return false;
        if (filters.counsellor !== "all" && (r.counsellor || "") !== filters.counsellor) return false;
        if (
          filters.student.trim() &&
          !r.name?.toLowerCase().includes(filters.student.trim().toLowerCase())
        )
          return false;
        return true;
      })
      .map((r) => {
        const { percent, marked, lastDate } = computeAttendance(r._id);
        return {
          ...r,
          attendance: percent,
          attendanceMarked: marked,
          date: lastDate || r.enrollmentDate,
          performance: derivePerformance({ performance: r.performanceRaw }, r.progress),
        };
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [report, filters, attendanceByStudent]);

  // ---------- Summary stats ----------
  const stats = useMemo(() => {
    if (!filteredReport.length) {
      return { total: 0, avgAttendance: 0, avgProgress: 0, excellentCount: 0 };
    }
    const total = filteredReport.length;
    const avgAttendance = Math.round(
      filteredReport.reduce((sum, r) => sum + Number(r.attendance || 0), 0) / total
    );
    const avgProgress = Math.round(
      filteredReport.reduce((sum, r) => sum + Number(r.progress || 0), 0) / total
    );
    const excellentCount = filteredReport.filter(
      (r) => (r.performance || "").toString().toLowerCase() === "excellent"
    ).length;
    return { total, avgAttendance, avgProgress, excellentCount };
  }, [filteredReport]);

  // ---------- Chart data: average attendance & progress per course ----------
  const chartData = useMemo(() => {
    const byCourse = {};
    filteredReport.forEach((r) => {
      const course = r.course || "Unassigned";
      if (!byCourse[course]) {
        byCourse[course] = { course, attendanceSum: 0, progressSum: 0, count: 0 };
      }
      byCourse[course].attendanceSum += Number(r.attendance || 0);
      byCourse[course].progressSum += Number(r.progress || 0);
      byCourse[course].count += 1;
    });
    return Object.values(byCourse).map((c) => ({
      course: c.course,
      attendance: Math.round(c.attendanceSum / c.count),
      progress: Math.round(c.progressSum / c.count),
    }));
  }, [filteredReport]);

  const exportRows = () =>
    filteredReport.map((r) => ({
      Student: r.name,
      Course: r.course,
      Trainer: r.trainer || "—",
      Counsellor: r.counsellor || "—",
      Date: r.date || "—",
      "Attendance %": r.attendanceMarked ? r.attendance : "Not marked",
      "Progress %": r.progress,
      Performance: r.performance,
    }));

  // ---------- Client-side PDF export ----------
  const exportPDF = () => {
    setExporting("pdf");
    try {
      const doc = new jsPDF();

      doc.setFont("helvetica", "bold");
      doc.setFontSize(16);
      doc.text("Student performance report", 14, 18);

      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.setTextColor(100);
      doc.text(`Generated on ${new Date().toLocaleDateString()}`, 14, 25);

      doc.setFontSize(11);
      doc.setTextColor(30);
      doc.text(
        `Students: ${stats.total}   Avg attendance: ${stats.avgAttendance}%   Avg progress: ${stats.avgProgress}%`,
        14,
        33
      );

      autoTable(doc, {
        startY: 40,
        head: [
          ["Student", "Course", "Trainer", "Counsellor", "Date", "Attendance %", "Progress %", "Performance"],
        ],
        body: filteredReport.map((r) => [
          r.name,
          r.course,
          r.trainer || "—",
          r.counsellor || "—",
          r.date || "—",
          r.attendanceMarked ? `${r.attendance}%` : "Not marked",
          `${r.progress}%`,
          r.performance,
        ]),
        headStyles: { fillColor: [27, 36, 56] },
        styles: { fontSize: 8.5, cellPadding: 4 },
        alternateRowStyles: { fillColor: [247, 249, 252] },
      });

      doc.save(`student-report-${Date.now()}.pdf`);
    } finally {
      setExporting("");
    }
  };

  // ---------- Client-side Excel export ----------
  const exportExcel = () => {
    setExporting("excel");
    try {
      const worksheet = XLSX.utils.json_to_sheet(exportRows());
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Report");
      XLSX.writeFile(workbook, `student-report-${Date.now()}.xlsx`);
    } finally {
      setExporting("");
    }
  };

  // ---------- Client-side CSV export ----------
  const exportCSV = () => {
    setExporting("csv");
    try {
      const rows = exportRows();
      const headers = Object.keys(
        rows[0] || {
          Student: "",
          Course: "",
          Trainer: "",
          Counsellor: "",
          Date: "",
          "Attendance %": "",
          "Progress %": "",
          Performance: "",
        }
      );
      const escapeCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;
      const csvContent = [
        headers.map(escapeCell).join(","),
        ...rows.map((row) => headers.map((h) => escapeCell(row[h])).join(",")),
      ].join("\n");

      const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `student-report-${Date.now()}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } finally {
      setExporting("");
    }
  };

  return (
    <div className="layout">
      <Sidebar active="Reports" />
      <div className="main rpt-page">
        <Navbar />

        <div className="rpt-header">
          <div className="rpt-title-row">
            <BackButton />
            <h2 className="rpt-page-title">Reports</h2>
          </div>
          <div className="rpt-export-group">
            <button className="rpt-export-btn" onClick={exportPDF} disabled={!!exporting}>
              {exporting === "pdf" ? "Preparing…" : "Export PDF"}
            </button>
            <button className="rpt-export-btn" onClick={exportExcel} disabled={!!exporting}>
              {exporting === "excel" ? "Preparing…" : "Export Excel"}
            </button>
            <button className="rpt-export-btn" onClick={exportCSV} disabled={!!exporting}>
              {exporting === "csv" ? "Preparing…" : "Export CSV"}
            </button>
          </div>
        </div>

        {/* FILTER BAR */}
        <div className="rpt-filter-bar">
          <div className="rpt-filter-field">
            <label className="rpt-filter-label">From</label>
            <input
              className="rpt-filter-input"
              type="date"
              value={filters.startDate}
              onChange={(e) => updateFilter("startDate", e.target.value)}
            />
          </div>

          <div className="rpt-filter-field">
            <label className="rpt-filter-label">To</label>
            <input
              className="rpt-filter-input"
              type="date"
              value={filters.endDate}
              onChange={(e) => updateFilter("endDate", e.target.value)}
            />
          </div>

          <div className="rpt-filter-field">
            <label className="rpt-filter-label">Course</label>
            <select
              className="rpt-filter-input"
              value={filters.course}
              onChange={(e) => updateFilter("course", e.target.value)}
            >
              <option value="all">All courses</option>
              {courseOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="rpt-filter-field">
            <label className="rpt-filter-label">Trainer</label>
            <select
              className="rpt-filter-input"
              value={filters.trainer}
              onChange={(e) => updateFilter("trainer", e.target.value)}
            >
              <option value="all">All trainers</option>
              {trainerOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="rpt-filter-field">
            <label className="rpt-filter-label">Counsellor</label>
            <select
              className="rpt-filter-input"
              value={filters.counsellor}
              onChange={(e) => updateFilter("counsellor", e.target.value)}
            >
              <option value="all">All counsellors</option>
              {counsellorOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="rpt-filter-field rpt-filter-field--grow">
            <label className="rpt-filter-label">Student</label>
            <input
              className="rpt-filter-input"
              type="text"
              list="rpt-student-options"
              placeholder="Search by student name"
              value={filters.student}
              onChange={(e) => updateFilter("student", e.target.value)}
            />
            <datalist id="rpt-student-options">
              {studentOptions.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>

          {hasActiveFilters && (
            <button className="rpt-filter-clear" onClick={clearFilters} type="button">
              Clear filters
            </button>
          )}
        </div>

        {loadError && <div className="rpt-banner rpt-banner--error">{loadError}</div>}

        {/* SUMMARY STATS */}
        <div className="rpt-stat-grid">
          <div className="rpt-stat-card">
            <p className="rpt-stat-label">Total students</p>
            <p className="rpt-stat-value">{loading ? "—" : stats.total}</p>
          </div>
          <div className="rpt-stat-card">
            <p className="rpt-stat-label">Avg attendance</p>
            <p className="rpt-stat-value rpt-c-teal">{loading ? "—" : `${stats.avgAttendance}%`}</p>
          </div>
          <div className="rpt-stat-card">
            <p className="rpt-stat-label">Avg progress</p>
            <p className="rpt-stat-value rpt-c-purple">{loading ? "—" : `${stats.avgProgress}%`}</p>
          </div>
          <div className="rpt-stat-card">
            <p className="rpt-stat-label">Excellent performers</p>
            <p className="rpt-stat-value rpt-c-amber">{loading ? "—" : stats.excellentCount}</p>
          </div>
        </div>

        {/* CHART */}
        <div className="rpt-chart-card">
          <h3>Attendance vs. progress by course</h3>
          <p className="rpt-chart-subtitle">Average across all enrolled students</p>
          <div className="rpt-chart-legend">
            <span className="rpt-legend-item">
              <span className="rpt-legend-dot rpt-legend-dot--attendance" /> Attendance %
            </span>
            <span className="rpt-legend-item">
              <span className="rpt-legend-dot rpt-legend-dot--progress" /> Progress %
            </span>
          </div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EFF1F6" vertical={false} />
              <XAxis
                dataKey="course"
                tick={{ fontSize: 12, fill: "#56628A" }}
                axisLine={{ stroke: "#E3E6F0" }}
                tickLine={false}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "#56628A" }}
                axisLine={false}
                tickLine={false}
                width={36}
              />
              <Tooltip
                cursor={{ fill: "#F7F9FC" }}
                contentStyle={{
                  borderRadius: 8,
                  border: "1px solid #E3E6F0",
                  fontSize: 12.5,
                }}
              />
              <Bar dataKey="attendance" fill="#0F9B8E" radius={[4, 4, 0, 0]} />
              <Bar dataKey="progress" fill="#6B5FA8" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* DETAIL TABLE */}
        <div className="rpt-table-section">
          <table className="rpt-table">
            <thead>
              <tr>
                <th>Student</th>
                <th>Course</th>
                <th>Trainer</th>
                <th>Counsellor</th>
                <th>Last marked</th>
                <th>Attendance</th>
                <th>Course progress</th>
                <th>Performance</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                [1, 2, 3].map((i) => (
                  <tr className="rpt-skeleton-row" key={i}>
                    <td colSpan="8">
                      <div className="rpt-skeleton-bar" style={{ width: "100%" }} />
                    </td>
                  </tr>
                ))}

              {!loading &&
                filteredReport.map((r, i) => (
                  <tr key={r._id || i}>
                    <td className="rpt-cell-name">{r.name}</td>
                    <td className="rpt-cell-muted">{r.course}</td>
                    <td className="rpt-cell-muted">{r.trainer || "—"}</td>
                    <td className="rpt-cell-muted">{r.counsellor || "—"}</td>
                    <td className="rpt-cell-muted">{r.date || "—"}</td>
                    <td>
                      {r.attendanceMarked ? (
                        <div className="rpt-bar-cell">
                          <div className="rpt-bar-track">
                            <div
                              className={`rpt-bar-fill ${levelClass(r.attendance)}`}
                              style={{ width: `${Math.min(r.attendance, 100)}%` }}
                            />
                          </div>
                          <span className="rpt-bar-value">{r.attendance}%</span>
                        </div>
                      ) : (
                        <span className="rpt-tag-none">Not marked</span>
                      )}
                    </td>
                    <td>
                      <div className="rpt-bar-cell">
                        <div className="rpt-bar-track">
                          <div
                            className={`rpt-bar-fill ${levelClass(r.progress)}`}
                            style={{ width: `${Math.min(r.progress, 100)}%` }}
                          />
                        </div>
                        <span className="rpt-bar-value">{r.progress}%</span>
                      </div>
                    </td>
                    <td>
                      <span className={performanceClass(r.performance)}>{r.performance}</span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>

          {!loading && !loadError && filteredReport.length === 0 && (
            <div className="rpt-empty-state">
              <strong>No report data{hasActiveFilters ? " for these filters" : " yet"}</strong>
              {hasActiveFilters
                ? "Try clearing a filter to widen the results."
                : "Reports will appear here once students start logging attendance and progress."}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}