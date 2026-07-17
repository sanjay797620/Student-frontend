import React, { useEffect, useMemo, useState, useCallback } from "react";
import API from "../../services/api";
import BackButton from "../../components/BackButton";
import "../../styles/CounsellorAll.css";

function unwrap(res) {
    const payload = res?.data;
    return payload?.data !== undefined ? payload.data : payload;
}

function PercentBadge({ value }) {
    if (value === null) return <span className="percent-na">—</span>;

    let tone = "good";
    if (value < 60) tone = "low";
    else if (value < 80) tone = "mid";

    return (
        <div className="percent-cell">
            <div className="percent-track">
                <div
                    className={`percent-fill percent-${tone}`}
                    style={{ width: `${value}%` }}
                />
            </div>
            <span className={`percent-label percent-${tone}`}>{value}%</span>
        </div>
    );
}

export default function CounsellorAttendance() {
    const [records, setRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [dateFilter, setDateFilter] = useState("");
    const [batchFilter, setBatchFilter] = useState("All");

    const fetchAttendance = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            const res = await API.get("/attendance");
            setRecords(unwrap(res) || []);
        } catch (err) {
            console.error("Attendance Error:", err);
            setError("Couldn't load attendance records. Try refreshing the page.");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAttendance();
    }, [fetchAttendance]);

    const batchOptions = useMemo(() => {
        const unique = [...new Set(records.map((r) => r.batch).filter(Boolean))];
        return unique;
    }, [records]);

    // Backend returns one flat record per student per day.
    // Group them by date + batch so we can show a per-batch summary row.
    const groupedRecords = useMemo(() => {
        const groups = {};

        records.forEach((r) => {
            const dateKey = r.date?.slice(0, 10);
            const batchKey = r.batch || "—";
            const key = `${batchKey}_${dateKey}`;

            if (!groups[key]) {
                groups[key] = {
                    key,
                    date: dateKey,
                    batch: batchKey,
                    total: 0,
                    present: 0,
                };
            }

            groups[key].total += 1;
            if (r.status === "present") {
                groups[key].present += 1;
            }
        });

        return Object.values(groups);
    }, [records]);

    const filteredRecords = useMemo(() => {
        return groupedRecords
            .filter((r) => !dateFilter || r.date === dateFilter)
            .filter((r) => batchFilter === "All" || r.batch === batchFilter)
            .sort((a, b) => new Date(b.date) - new Date(a.date));
    }, [groupedRecords, dateFilter, batchFilter]);

    const hasActiveFilters = dateFilter || batchFilter !== "All";

    const clearFilters = () => {
        setDateFilter("");
        setBatchFilter("All");
    };

    return (
        <div className="attendance-page">
            <div className="dashboard-header">
                <div>
                    <div className="title-row">
                        <BackButton />
                        <h2>Attendance</h2>
                    </div>
                    <p className="dashboard-subtitle">
                        {loading
                            ? "Loading attendance records…"
                            : `${filteredRecords.length} of ${groupedRecords.length} record${groupedRecords.length === 1 ? "" : "s"} shown`}
                    </p>
                </div>
            </div>

            <div className="filter-bar">
                <div className="field">
                    <label className="field-label">Date</label>
                    <input
                        type="date"
                        value={dateFilter}
                        onChange={(e) => setDateFilter(e.target.value)}
                        className="input"
                        disabled={loading}
                    />
                </div>

                <div className="field">
                    <label className="field-label">Batch</label>
                    <select
                        value={batchFilter}
                        onChange={(e) => setBatchFilter(e.target.value)}
                        className="input"
                        disabled={loading || batchOptions.length === 0}
                    >
                        <option value="All">All batches</option>
                        {batchOptions.map((b) => (
                            <option key={b} value={b}>
                                {b}
                            </option>
                        ))}
                    </select>
                </div>

                {hasActiveFilters && (
                    <button
                        type="button"
                        className="btn-ghost clear-filters"
                        onClick={clearFilters}
                    >
                        Clear filters
                    </button>
                )}
            </div>

            {error && (
                <div className="alert-banner" role="alert">
                    {error}
                </div>
            )}

            <div className="card attendance-card">
                <table className="attendance-table">
                    <thead>
                        <tr>
                            <th>Date</th>
                            <th>Batch</th>
                            <th>Total Students</th>
                            <th>Attendance %</th>
                        </tr>
                    </thead>

                    <tbody>
                        {loading ? (
                            Array.from({ length: 6 }).map((_, i) => (
                                <tr key={`skeleton-${i}`}>
                                    <td><span className="skeleton-block" /></td>
                                    <td><span className="skeleton-block" /></td>
                                    <td><span className="skeleton-block" /></td>
                                    <td><span className="skeleton-block" /></td>
                                </tr>
                            ))
                        ) : filteredRecords.length > 0 ? (
                            filteredRecords.map((r) => (
                                <tr key={r.key}>
                                    <td>{r.date}</td>

                                    <td>
                                        <span className="batch-pill">{r.batch}</span>
                                    </td>

                                    <td>{r.total}</td>

                                    <td>
                                        <PercentBadge
                                            value={
                                                r.total > 0
                                                    ? Math.round((r.present / r.total) * 100)
                                                    : null
                                            }
                                        />
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="4" className="table-empty">
                                    {groupedRecords.length === 0
                                        ? "No attendance has been recorded yet."
                                        : "No records match these filters."}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}