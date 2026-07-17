import React, { useEffect, useState, useCallback } from "react";
import API from "../../services/api";
import "../../styles/CounsellorAll.css";

const icons = {
    course: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"> <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6.5A2.5 2.5 0 0 0 4 21.5v-16Z" /> <path d="M4 19a2.5 2.5 0 0 1 2.5-2.5H20" /> </svg>
    ),
    students: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"> <circle cx="9" cy="8" r="3.2" /> <path d="M2.5 19.5c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5" /> <circle cx="17" cy="8.5" r="2.4" /> <path d="M15.5 14.3c2.7.4 4.5 2.2 4.5 5.2" /> </svg>
    ),
    batch: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"> <rect x="3" y="4" width="7" height="7" rx="1.2" /> <rect x="14" y="4" width="7" height="7" rx="1.2" /> <rect x="3" y="15" width="7" height="7" rx="1.2" /> <rect x="14" y="15" width="7" height="7" rx="1.2" /> </svg>
    ),
    attendance: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"> <rect x="3.5" y="4.5" width="17" height="16" rx="2" /> <path d="M8 3v3M16 3v3M3.5 9.5h17" /> <path d="M8 14l2.2 2.2L16 11" /> </svg>
    ),
    trainer: (<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"> <circle cx="12" cy="7.5" r="3.5" /> <path d="M4.5 20c0-4.1 3.4-6.8 7.5-6.8s7.5 2.7 7.5 6.8" /> </svg>
    ),
};

function unwrap(res) {
    const payload = res?.data;
    return payload?.data !== undefined ? payload.data : payload;
}

function StatCard({ label, value, icon, accent, loading, error }) {
    return (
        <div className={`stat-card accent-${accent}`}>
            <div className="stat-icon">{icons[icon]}</div>
            <div className="stat-body">
                <span className="stat-label">{label}</span>
                {loading ? (
                    <span className="stat-value stat-skeleton"> </span>
                ) : error ? (
                    <span className="stat-value stat-error-text">—</span>
                ) : (
                    <span className="stat-value">{value}</span>
                )}
                {error && <span className="stat-error-note">Couldn't load</span>}
            </div>
        </div>
    );
}

export default function CounsellorDashboard() {
    const [counts, setCounts] = useState({});
    const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(true);
    const [lastUpdated, setLastUpdated] = useState(null);

    const fetchAll = useCallback(async () => {
        setLoading(true);

        const results = await Promise.allSettled([
            API.get("/courses"),
            API.get("/students"),
            API.get("/attendance"),
            API.get("/trainers"),
        ]);

        const [coursesRes, studentsRes, attendanceRes, trainersRes] = results;

        const nextCounts = {};
        const nextErrors = {};

        if (coursesRes.status === "fulfilled") {
            const list = unwrap(coursesRes.value);
            nextCounts.courses = Array.isArray(list) ? list.length : 0;
        } else {
            nextErrors.courses = true;
            nextCounts.courses = 0;
        }

        if (studentsRes.status === "fulfilled") {
            const list = unwrap(studentsRes.value) || [];
            nextCounts.students = Array.isArray(list) ? list.length : 0;

            // Batches are no longer a separate collection — they're a plain
            // text field on each student (e.g. "Morning", "Evening").
            // "Total Batches" = number of distinct batch names in use.
            const uniqueBatches = new Set(
                (Array.isArray(list) ? list : [])
                    .map((s) => s.batch)
                    .filter((b) => b && String(b).trim())
            );
            nextCounts.batches = uniqueBatches.size;
        } else {
            nextErrors.students = true;
            nextErrors.batches = true;
            nextCounts.students = 0;
            nextCounts.batches = 0;
        }

        if (attendanceRes.status === "fulfilled") {
            const list = unwrap(attendanceRes.value);
            nextCounts.attendance = Array.isArray(list) ? list.length : 0;
        } else {
            nextErrors.attendance = true;
            nextCounts.attendance = 0;
        }

        if (trainersRes.status === "fulfilled") {
            const list = unwrap(trainersRes.value);
            nextCounts.trainers = Array.isArray(list) ? list.length : 0;
        } else {
            nextErrors.trainers = true;
            nextCounts.trainers = 0;
        }

        setCounts(nextCounts);
        setErrors(nextErrors);
        setLastUpdated(new Date());
        setLoading(false);
    }, []);

    useEffect(() => {
        fetchAll();
    }, [fetchAll]);

    const CARD_DEFS = [
        { key: "courses", label: "Total Courses", icon: "course", accent: "teal" },
        { key: "students", label: "Total Students", icon: "students", accent: "blue" },
        { key: "batches", label: "Active Batches", icon: "batch", accent: "purple" },
        { key: "attendance", label: "Attendance Records", icon: "attendance", accent: "amber" },
        { key: "trainers", label: "Total Trainers", icon: "trainer", accent: "teal" },
    ];

    const anyError = Object.keys(errors).length > 0;

    return (
        <div className="counsellor-dashboard">
            <div className="dashboard-header">
                <div>
                    <h2>Counsellor Dashboard</h2>
                    <p className="dashboard-subtitle">
                        Overview of courses, students, batches and attendance.
                    </p>
                </div>
                <div className="dashboard-header-right">
                    {lastUpdated && !loading && (
                        <span className="last-updated">
                            Updated {lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </span>
                    )}
                    <button className="btn-refresh" onClick={fetchAll} disabled={loading}>
                        {loading ? "Refreshing…" : "Refresh"}
                    </button>
                </div>
            </div>

            {anyError && !loading && (
                <div className="alert-banner" role="alert">
                    Some figures couldn't be loaded. Try refreshing.
                </div>
            )}

            <div className="stat-grid">
                {CARD_DEFS.map((c) => (
                    <StatCard
                        key={c.key}
                        label={c.label}
                        value={counts[c.key]}
                        icon={c.icon}
                        accent={c.accent}
                        loading={loading}
                        error={errors[c.key]}
                    />
                ))}
            </div>
        </div>
    );
}