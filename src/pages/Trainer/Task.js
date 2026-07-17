import React, { useEffect, useMemo, useState, useCallback } from "react";
import API from "../../services/api";
import TrainerSidebar from "../../components/TrainerSidebar";
import Navbar from "../../components/TrainerNavbar";
import BackButton from "../../components/BackButton";
import "../../styles/TrainerAll.css";

const emptyForm = {
    studentId: "",
    course: "",
    batch: "",
    title: "",
    description: "",
    totalMarks: "",
    dueDate: "",
};

const BATCHES = ["Morning", "Evening"];

function unwrap(res) {
    return res?.data?.data !== undefined ? res.data.data : res?.data;
}

function getErrorMessage(err, fallback) {
    return err?.response?.data?.message || err?.response?.data?.errors?.join(", ") || fallback;
}

function getTaskStatus(task) {
    if (task.status === "completed") return "Completed";

    if (!task.dueDate) return "Pending";

    const due = new Date(task.dueDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);

    const diffDays = Math.round((due - today) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return "Overdue";
    if (diffDays <= 2) return "Due Soon";
    return "Pending";
}

const STATUS_STYLES = {
    Completed: "badge green",
    Overdue: "badge red",
    "Due Soon": "badge amber",
    Pending: "badge grey",
};

export default function TaskPage() {
    const [myTrainerId, setMyTrainerId] = useState(null);
    const [students, setStudents] = useState([]);
    const [courses, setCourses] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [form, setForm] = useState(emptyForm);

    const [loadingContext, setLoadingContext] = useState(true);
    const [loadingTasks, setLoadingTasks] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [formErrors, setFormErrors] = useState({});

    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    const fetchContext = useCallback(async () => {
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

            const [studentsRes, coursesRes] = await Promise.all([
                API.get("/students"),
                API.get("/courses"),
            ]);

            const allStudents = unwrap(studentsRes) || [];
            const myStudents = allStudents.filter(
                (s) => String(s.trainer?._id) === String(myTrainer._id)
            );
            setStudents(myStudents);

            const allCourses = unwrap(coursesRes) || [];
            const myCourses = allCourses.filter(
                (c) => String(c.trainer?._id) === String(myTrainer._id)
            );
            setCourses(myCourses);
        } catch (err) {
            console.error("Context load error:", err);
            setError("Couldn't load students/courses. Refresh to try again.");
        } finally {
            setLoadingContext(false);
        }
    }, []);

    const fetchTasks = useCallback(async () => {
        if (!myTrainerId) return;
        try {
            setLoadingTasks(true);
            const res = await API.get(`/tasks?trainerId=${myTrainerId}`);
            setTasks(unwrap(res) || []);
        } catch (err) {
            console.error("Tasks API error:", err);
            setError("Couldn't load tasks. Refresh to try again.");
        } finally {
            setLoadingTasks(false);
        }
    }, [myTrainerId]);

    useEffect(() => {
        fetchContext();
    }, [fetchContext]);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    const validate = () => {
        const errs = {};
        if (!form.studentId) errs.studentId = "Choose a student";
        if (!form.course) errs.course = "Choose a course";
        if (!form.batch) errs.batch = "Choose a batch";
        if (!form.title.trim()) errs.title = "Give the task a title";
        if (!form.totalMarks || Number(form.totalMarks) < 1)
            errs.totalMarks = "Total marks must be at least 1";
        if (!form.dueDate) errs.dueDate = "Pick a due date";
        else if (new Date(form.dueDate) < new Date(new Date().toDateString())) {
            errs.dueDate = "Due date can't be in the past";
        }
        setFormErrors(errs);
        return Object.keys(errs).length === 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!validate() || !myTrainerId) return;

        try {
            setSubmitting(true);
            setError("");

            await API.post("/tasks", {
                trainerId: myTrainerId,
                studentId: form.studentId,
                course: form.course,
                batch: form.batch,
                title: form.title,
                description: form.description,
                totalMarks: Number(form.totalMarks),
                dueDate: form.dueDate,
            });

            setForm(emptyForm);
            setFormErrors({});
            fetchTasks();
        } catch (err) {
            console.error("Create task error:", err);

            if (err.response?.status === 401) {
                setError("Session expired. Please login again.");
            } else {
                setError(getErrorMessage(err, "Couldn't assign the task. Try again."));
            }
        } finally {
            setSubmitting(false);
        }
    };

    const filteredTasks = useMemo(() => {
        return tasks
            .map((t) => ({ ...t, _derivedStatus: getTaskStatus(t) }))
            .filter((t) => {
                const studentName = t.student?.user?.name || "";
                const matchesSearch =
                    !search ||
                    t.title?.toLowerCase().includes(search.toLowerCase()) ||
                    studentName.toLowerCase().includes(search.toLowerCase());

                const matchesStatus =
                    statusFilter === "All" || t._derivedStatus === statusFilter;

                return matchesSearch && matchesStatus;
            })
            .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
    }, [tasks, search, statusFilter]);

    return (
        <div className="trainer-layout">
            <TrainerSidebar />

            <div className="trainer-main">
                <Navbar />

                <div className="task-page">
                    <div className="task-page-header">
                        <div className="task-title-row">
                            <BackButton />
                            <div>
                                <h2>Assign Task</h2>
                                <p className="task-page-subtitle">
                                    Set up work for a student and track it through to completion.
                                </p>
                            </div>
                        </div>
                    </div>

                        {error && (
                            <div className="alert-banner" role="alert">
                                {error}
                            </div>
                        )}

                        <div className="card">
                            <form onSubmit={handleSubmit} className="form-grid" noValidate>
                                <div className="field">
                                    <select
                                        value={form.studentId}
                                        onChange={(e) =>
                                            setForm({ ...form, studentId: e.target.value })
                                        }
                                        className={`input ${formErrors.studentId ? "input-error" : ""}`}
                                        disabled={loadingContext}
                                    >
                                        <option value="">
                                            {loadingContext ? "Loading students…" : "Select student"}
                                        </option>
                                        {students.map((s) => (
                                            <option key={s._id} value={s._id}>
                                                {s.user?.name || "-"}
                                            </option>
                                        ))}
                                    </select>
                                    {formErrors.studentId && (
                                        <span className="field-error">{formErrors.studentId}</span>
                                    )}
                                </div>

                                <div className="field">
                                    <select
                                        value={form.course}
                                        onChange={(e) =>
                                            setForm({ ...form, course: e.target.value })
                                        }
                                        className={`input ${formErrors.course ? "input-error" : ""}`}
                                        disabled={loadingContext}
                                    >
                                        <option value="">
                                            {loadingContext ? "Loading courses…" : "Select course"}
                                        </option>
                                        {courses.map((c) => (
                                            <option key={c._id} value={c._id}>
                                                {c.courseName}
                                            </option>
                                        ))}
                                    </select>
                                    {formErrors.course && (
                                        <span className="field-error">{formErrors.course}</span>
                                    )}
                                </div>

                                <div className="field">
                                    <select
                                        value={form.batch}
                                        onChange={(e) =>
                                            setForm({ ...form, batch: e.target.value })
                                        }
                                        className={`input ${formErrors.batch ? "input-error" : ""}`}
                                    >
                                        <option value="">Select batch</option>
                                        {BATCHES.map((b) => (
                                            <option key={b} value={b}>
                                                {b}
                                            </option>
                                        ))}
                                    </select>
                                    {formErrors.batch && (
                                        <span className="field-error">{formErrors.batch}</span>
                                    )}
                                </div>

                                <div className="field">
                                    <input
                                        type="text"
                                        placeholder="Task title"
                                        value={form.title}
                                        onChange={(e) =>
                                            setForm({ ...form, title: e.target.value })
                                        }
                                        className={`input ${formErrors.title ? "input-error" : ""}`}
                                    />
                                    {formErrors.title && (
                                        <span className="field-error">{formErrors.title}</span>
                                    )}
                                </div>

                                <div className="field">
                                    <input
                                        type="number"
                                        placeholder="Total marks"
                                        min="1"
                                        value={form.totalMarks}
                                        onChange={(e) =>
                                            setForm({ ...form, totalMarks: e.target.value })
                                        }
                                        className={`input ${formErrors.totalMarks ? "input-error" : ""}`}
                                    />
                                    {formErrors.totalMarks && (
                                        <span className="field-error">{formErrors.totalMarks}</span>
                                    )}
                                </div>

                                <div className="field">
                                    <input
                                        type="date"
                                        value={form.dueDate}
                                        onChange={(e) =>
                                            setForm({ ...form, dueDate: e.target.value })
                                        }
                                        className={`input ${formErrors.dueDate ? "input-error" : ""}`}
                                    />
                                    {formErrors.dueDate && (
                                        <span className="field-error">{formErrors.dueDate}</span>
                                    )}
                                </div>

                                <textarea
                                    placeholder="Task description (optional)"
                                    value={form.description}
                                    onChange={(e) =>
                                        setForm({ ...form, description: e.target.value })
                                    }
                                    className="input"
                                    rows="3"
                                />

                                <button
                                    type="submit"
                                    className="btn-primary"
                                    disabled={submitting}
                                >
                                    {submitting ? "Assigning…" : "Assign task"}
                                </button>
                            </form>
                        </div>

                        <div className="task-list-header">
                            <h3>Task list</h3>

                            <div className="task-list-controls">
                                <input
                                    type="text"
                                    placeholder="Search by student or title"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    className="input input-search"
                                />

                                <select
                                    value={statusFilter}
                                    onChange={(e) => setStatusFilter(e.target.value)}
                                    className="input input-filter"
                                >
                                    <option value="All">All students</option>
                                    <option value="Overdue">Overdue</option>
                                    <option value="Due Soon">Due soon</option>
                                    <option value="Pending">Pending</option>
                                    <option value="Completed">Completed</option>
                                </select>
                            </div>
                        </div>

                        <div className="card">
                            <table className="trainer-table">
                                <thead>
                                    <tr>
                                        <th>Student</th>
                                        <th>Course</th>
                                        <th>Batch</th>
                                        <th>Title</th>
                                        <th>Due date</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {loadingTasks ? (
                                        <tr>
                                            <td colSpan="6" className="table-empty">
                                                Loading tasks…
                                            </td>
                                        </tr>
                                    ) : filteredTasks.length > 0 ? (
                                        filteredTasks.map((t) => (
                                            <tr key={t._id}>
                                                <td>{t.student?.user?.name || "-"}</td>
                                                <td>{t.course?.courseName || "-"}</td>
                                                <td>{t.batch || "-"}</td>
                                                <td>{t.title}</td>
                                                <td>{t.dueDate?.slice(0, 10)}</td>
                                                <td>
                                                    <span className={STATUS_STYLES[t._derivedStatus]}>
                                                        {t._derivedStatus}
                                                    </span>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan="6" className="table-empty">
                                                {tasks.length === 0
                                                    ? "No tasks yet — assign one above to get started."
                                                    : "No tasks match your search."}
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