import React, { useEffect, useMemo, useState, useCallback } from "react";
import API from "../../services/api";
import BackButton from "../../components/BackButton";
import "../../styles/CounsellorAll.css";

function unwrap(res) {
    const payload = res?.data;
    return payload?.data !== undefined ? payload.data : payload;
}

export default function CounsellorStudents() {
    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");

    //  Fetch students from API
    const fetchStudents = useCallback(async () => {
        try {
            setLoading(true);
            setError("");

            const res = await API.get("/students"); // API CALL
            setStudents(unwrap(res) || []);
        } catch (err) {
            console.error("API ERROR:", err);

            if (err.response?.status === 401) {
                setError("Session expired. Please login again.");
            } else {
                setError("Couldn't load students. Try refreshing the page.");
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchStudents();
    }, [fetchStudents]);

    //  Search filter
    const filteredStudents = useMemo(() => {
        if (!search) return students;
        return students.filter((s) =>
            s.user?.name?.toLowerCase().includes(search.toLowerCase())
        );
    }, [students, search]);

    return (
        <div className="students-page">
            <div className="dashboard-header">
                <div>
                    <div className="title-row">
                        <BackButton />
                        <h2>Students</h2>
                    </div>
                    <p className="dashboard-subtitle">
                        {loading
                            ? "Loading student list…"
                            : `${students.length} student${students.length === 1 ? "" : "s"} enrolled`}
                    </p>
                </div>
                <input
                    type="text"
                    placeholder="Search by name"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="input input-search"
                    disabled={loading || students.length === 0}
                />
            </div>

            {/*  Error UI */}
            {error && (
                <div className="alert-banner" role="alert">
                    {error}
                </div>
            )}

            <div className="card students-card">
                <table className="students-table">
                    <thead>
                        <tr>
                            <th>Name</th>
                            <th>Course</th>
                            <th>Trainer</th>
                            <th>Batch</th>
                            <th>Status</th>
                        </tr>
                    </thead>

                    <tbody>
                        {/* Loading Skeleton */}
                        {loading ? (
                            Array.from({ length: 6 }).map((_, i) => (
                                <tr key={`skeleton-${i}`} className="skeleton-row">
                                    <td><span className="skeleton-block skeleton-name" /></td>
                                    <td><span className="skeleton-block skeleton-course" /></td>
                                    <td><span className="skeleton-block skeleton-course" /></td>
                                    <td><span className="skeleton-block skeleton-batch" /></td>
                                    <td><span className="skeleton-block skeleton-batch" /></td>
                                </tr>
                            ))
                        ) : filteredStudents.length > 0 ? (
                            filteredStudents.map((s) => (
                                <tr key={s._id}>
                                    <td data-label="Name">
                                        <div className="student-name-cell">
                                            <span className="student-avatar">
                                                {s.user?.name?.charAt(0)?.toUpperCase() || "?"}
                                            </span>
                                            <span>{s.user?.name || "-"}</span>
                                        </div>
                                    </td>

                                    <td data-label="Course">
                                        <span className="course-pill">
                                            {s.course?.courseName || "—"}
                                        </span>
                                    </td>

                                    <td data-label="Trainer">
                                        <span>{s.trainer?.user?.name || "—"}</span>
                                    </td>

                                    <td data-label="Batch">
                                        <span className="batch-pill">
                                            {s.batch || "—"}
                                        </span>
                                    </td>

                                    <td data-label="Status">
                                        <span className={`badge ${s.status === "active" ? "green" : "grey"}`}>
                                            {s.status || "—"}
                                        </span>
                                    </td>
                                </tr>
                            ))
                        ) : (
                            <tr>
                                <td colSpan="5" className="table-empty">
                                    {students.length === 0
                                        ? "No students have been added yet."
                                        : "No students match your search."}
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}