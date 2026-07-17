import React, { useEffect, useMemo, useState, useCallback } from "react";
import TrainerSidebar from "../../components/TrainerSidebar";
import Navbar from "../../components/TrainerNavbar";
import BackButton from "../../components/BackButton";
import API from "../../services/api";
import "../../styles/TrainerAll.css";

const BATCHES = ["Morning", "Evening"];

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

export default function TakeAttendance() {
    const [myTrainerId, setMyTrainerId] = useState(null);
    const [batch, setBatch] = useState("");
    const [students, setStudents] = useState([]);
    const [attendance, setAttendance] = useState({});
    const [existingRecordMap, setExistingRecordMap] = useState({});
    const [records, setRecords] = useState([]);

    const [loadingContext, setLoadingContext] = useState(true);
    const [loadingStudents, setLoadingStudents] = useState(false);
    const [loadingRecords, setLoadingRecords] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [saved, setSaved] = useState(false);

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

    const fetchRecords = useCallback(async () => {
        if (!myTrainerId) return;
        setLoadingRecords(true);
        try {
            const res = await API.get("/attendance");
            const all = unwrap(res) || [];
            const mine = all.filter(
                (r) => String(r.markedBy?._id) === String(myTrainerId)
            );
            setRecords(mine);
        } catch (err) {
            setRecords([]);
        } finally {
            setLoadingRecords(false);
        }
    }, [myTrainerId]);

    useEffect(() => {
        fetchRecords();
    }, [fetchRecords]);

    useEffect(() => {
        if (!batch) {
            setStudents([]);
            setAttendance({});
            setExistingRecordMap({});
            return;
        }

        const loadBatchData = async () => {
            setLoadingStudents(true);
            setError("");
            setSaved(false);
            try {
                const [studentsRes, todaysAttendanceRes] = await Promise.all([
                    API.get(`/students?batch=${encodeURIComponent(batch)}`),
                    API.get(`/attendance?batch=${encodeURIComponent(batch)}&date=${today}`),
                ]);

                const studentList = unwrap(studentsRes) || [];
                setStudents(studentList);

                const todaysRecords = unwrap(todaysAttendanceRes) || [];
                const recordMap = {};
                const initialAttendance = {};

                studentList.forEach((s) => {
                    initialAttendance[s._id] = "present";
                });

                todaysRecords.forEach((r) => {
                    const sid = r.student?._id;
                    if (!sid) return;
                    recordMap[sid] = r._id;
                    initialAttendance[sid] = r.status;
                });

                setExistingRecordMap(recordMap);
                setAttendance(initialAttendance);
            } catch (err) {
                setError(getErrorMessage(err, "Couldn't load students for this batch. Try again."));
                setStudents([]);
            } finally {
                setLoadingStudents(false);
            }
        };

        loadBatchData();
    }, [batch, today]);

    const handleChange = (id, value) => {
        setAttendance((prev) => ({ ...prev, [id]: value }));
    };

    const markAll = (status) => {
        const updated = {};
        students.forEach((s) => {
            updated[s._id] = status;
        });
        setAttendance(updated);
    };

    const summary = useMemo(() => {
        const values = Object.values(attendance);
        return {
            present: values.filter((v) => v === "present").length,
            absent: values.filter((v) => v === "absent").length,
        };
    }, [attendance]);

    const hasExistingForToday = Object.keys(existingRecordMap).length > 0;

    const handleSubmit = async () => {
        if (students.length === 0 || !myTrainerId) return;
        setSubmitting(true);
        setError("");
        setSaved(false);

        try {
            const results = await Promise.allSettled(
                students.map((s) => {
                    const status = attendance[s._id] || "present";
                    const existingId = existingRecordMap[s._id];

                    if (existingId) {
                        return API.put(`/attendance/${existingId}`, { status });
                    }

                    return API.post("/attendance", {
                        studentId: s._id,
                        batch,
                        date: today,
                        status,
                        markedById: myTrainerId,
                    });
                })
            );

            const failed = results.filter((r) => r.status === "rejected");
            if (failed.length > 0) {
                setError(
                    `Saved ${results.length - failed.length} of ${results.length} records. Some entries failed — try again.`
                );
            } else {
                setSaved(true);
            }

            const todaysAttendanceRes = await API.get(
                `/attendance?batch=${encodeURIComponent(batch)}&date=${today}`
            );
            const todaysRecords = unwrap(todaysAttendanceRes) || [];
            const recordMap = {};
            todaysRecords.forEach((r) => {
                if (r.student?._id) recordMap[r.student._id] = r._id;
            });
            setExistingRecordMap(recordMap);

            fetchRecords();
        } catch (err) {
            setError(getErrorMessage(err, "Couldn't save attendance. Try again."));
        } finally {
            setSubmitting(false);
        }
    };

    const groupedRecords = useMemo(() => {
        const groups = {};

        records.forEach((r) => {
            const dateKey = r.date?.slice(0, 10);
            const key = `${r.batch}_${dateKey}`;

            if (!groups[key]) {
                groups[key] = {
                    key,
                    date: dateKey,
                    batchName: r.batch || "-",
                    present: 0,
                    absent: 0,
                };
            }

            if (r.status === "present") groups[key].present += 1;
            else if (r.status === "absent") groups[key].absent += 1;
        });

        return Object.values(groups).sort(
            (a, b) => new Date(b.date) - new Date(a.date)
        );
    }, [records]);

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
                                <h2>Take attendance</h2>
                                <p className="task-page-subtitle">{todayLabel}</p>
                            </div>
                        </div>
                    </div>

                    {error && (
                        <div className="alert-banner" role="alert">
                            {error}
                        </div>
                    )}
                    {saved && (
                        <div className="alert-banner alert-success" role="status">
                            Attendance saved for {batch} batch.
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
                            <div className="attendance-list-header">
                                <h3>Students</h3>
                                {students.length > 0 && (
                                    <div className="attendance-actions">
                                        <span className="attendance-summary">
                                            <span className="dot dot-green" /> {summary.present} present
                                            &nbsp;·&nbsp;
                                            <span className="dot dot-red" /> {summary.absent} absent
                                        </span>
                                        <button
                                            type="button"
                                            className="btn-ghost"
                                            onClick={() => markAll("present")}
                                        >
                                            Mark all present
                                        </button>
                                        <button
                                            type="button"
                                            className="btn-ghost"
                                            onClick={() => markAll("absent")}
                                        >
                                            Mark all absent
                                        </button>
                                    </div>
                                )}
                            </div>

                            {hasExistingForToday && (
                                <p className="already-submitted-note">
                                    Attendance for {batch} batch today has already been submitted — saving again will update it.
                                </p>
                            )}

                            {loadingStudents ? (
                                <p className="table-empty">Loading students…</p>
                            ) : students.length > 0 ? (
                                <>
                                    <table className="trainer-table">
                                        <thead>
                                            <tr>
                                                <th>Name</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {students.map((s) => (
                                                <tr key={s._id}>
                                                    <td>{s.user?.name || "-"}</td>
                                                    <td>
                                                        <div className="status-toggle">
                                                            <button
                                                                type="button"
                                                                className={`toggle-btn toggle-present ${attendance[s._id] === "present" ? "active" : ""
                                                                    }`}
                                                                onClick={() => handleChange(s._id, "present")}
                                                            >
                                                                Present
                                                            </button>
                                                            <button
                                                                type="button"
                                                                className={`toggle-btn toggle-absent ${attendance[s._id] === "absent" ? "active" : ""
                                                                    }`}
                                                                onClick={() => handleChange(s._id, "absent")}
                                                            >
                                                                Absent
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>

                                    <button
                                        className="btn-primary"
                                        onClick={handleSubmit}
                                        disabled={submitting}
                                    >
                                        {submitting
                                            ? "Saving…"
                                            : hasExistingForToday
                                                ? "Update attendance"
                                                : "Submit attendance"}
                                    </button>
                                </>
                            ) : (
                                <p className="table-empty">No students found in this batch.</p>
                            )}
                        </div>
                    )}

                    <div className="card">
                        <h3>Attendance records</h3>
                        <table className="trainer-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Batch</th>
                                    <th>Present</th>
                                    <th>Absent</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loadingRecords ? (
                                    <tr>
                                        <td colSpan="4" className="table-empty">
                                            Loading records…
                                        </td>
                                    </tr>
                                ) : groupedRecords.length > 0 ? (
                                    groupedRecords.map((r) => (
                                        <tr key={r.key}>
                                            <td>{r.date}</td>
                                            <td>{r.batchName}</td>
                                            <td>{r.present}</td>
                                            <td>{r.absent}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="4" className="table-empty">
                                            No attendance taken yet — submit a batch above.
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