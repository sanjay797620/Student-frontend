import React, { useEffect, useMemo, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import TrainerSidebar from "../../components/TrainerSidebar";
import Navbar from "../../components/TrainerNavbar";
// import BackButton from "../../components/BackButton";
import API from "../../services/api";
import "../../styles/TrainerPanel.css";

const getInitials = (name = "") =>
    name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");

const todayDateString = () => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
};

export default function TrainerDashboardHome() {
    const [courses, setCourses] = useState([]);
    const [students, setStudents] = useState([]);
    const [presentToday, setPresentToday] = useState([]);
    const [tasks, setTasks] = useState([]);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const navigate = useNavigate();

    const fetchDashboardData = useCallback(async () => {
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
                setCourses([]);
                setStudents([]);
                setPresentToday([]);
                setTasks([]);
                return;
            }

            const myTrainerId = myTrainer._id;

            const [coursesRes, studentsRes, attendanceRes, tasksRes] =
                await Promise.all([
                    API.get("/courses"),
                    API.get("/students"),
                    API.get(`/attendance?date=${todayDateString()}`),
                    API.get(`/tasks?trainerId=${myTrainerId}`),
                ]);

            const allCourses = coursesRes.data?.data || [];
            const myCourses = allCourses.filter(
                (c) => String(c.trainer?._id) === String(myTrainerId)
            );

            const allStudents = studentsRes.data?.data || [];
            const myStudents = allStudents.filter(
                (s) => String(s.trainer?._id) === String(myTrainerId)
            );

            const allAttendance = attendanceRes.data?.data || [];
            const myPresentToday = allAttendance.filter(
                (a) =>
                    String(a.markedBy?._id) === String(myTrainerId) &&
                    String(a.status).toLowerCase() === "present"
            );

            setCourses(myCourses);
            setStudents(myStudents);
            setPresentToday(myPresentToday);
            setTasks(tasksRes.data?.data || []);
        } catch (err) {
            console.error("Dashboard API error:", err);

            if (err.response?.status === 401) {
                setError("Session expired. Please login again.");
            } else {
                setError("Failed to load dashboard data.");
            }
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchDashboardData();
    }, [fetchDashboardData]);

    const stats = useMemo(
        () => ({
            totalCourses: courses.length,
            totalStudents: students.length,
            presentToday: presentToday.length,
            pendingTasks: tasks.filter((t) => t.status === "Pending").length,
        }),
        [courses, students, presentToday, tasks]
    );

    return (
    <div className="layout">
        <TrainerSidebar />

        <div className="main">
            <Navbar />

            {/* HEADER */}
            <div className="td-header">
                    <div>
                        <h2 className="page-title">Trainer Dashboard</h2>
                        <p className="td-subtitle">
                            {new Date().toLocaleDateString("en-IN", {
                                weekday: "long",
                                day: "numeric",
                                month: "long",
                                year: "numeric",
                            })}
                        </p>
                    </div>
            </div>

            {error && (
                <div className="alert-banner" role="alert">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="empty-state">Loading dashboard…</div>
            ) : (
                <>
                    <div className="td-stats">
                        <div className="td-stat">
                            <p className="td-stat-label">My courses</p>
                            <p className="td-stat-value">{stats.totalCourses}</p>
                        </div>

                        <div className="td-stat">
                            <p className="td-stat-label">My students</p>
                            <p className="td-stat-value c-teal">
                                {stats.totalStudents}
                            </p>
                        </div>

                        <div className="td-stat">
                            <p className="td-stat-label">Present today</p>
                            <p className="td-stat-value c-purple">
                                {stats.presentToday}
                            </p>
                        </div>

                        <div className="td-stat">
                            <p className="td-stat-label">Pending tasks</p>
                            <p className="td-stat-value c-amber">
                                {stats.pendingTasks}
                            </p>
                        </div>
                    </div>

                    <div className="td-card" style={{ marginBottom: 20 }}>
                        <div className="td-card-header">
                            <h3>My courses</h3>
                            <p>Courses assigned to you</p>
                        </div>

                        <div className="course-grid">
                            {courses.map((c) => (
                                <div className="course-card" key={c._id}>
                                    <div className="course-card-top">
                                        <p className="course-card-name">{c.courseName}</p>
                                        <span className="course-card-duration">
                                            {c.duration}
                                        </span>
                                    </div>

                                    <div className="course-card-footer">
                                        <span className="course-student-count">
                                            {
                                                students.filter(
                                                    (s) => String(s.course?._id) === String(c._id)
                                                ).length
                                            }{" "}
                                            student(s)
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {courses.length === 0 && (
                            <div className="empty-state">
                                <strong>No courses assigned yet</strong>
                                Once the admin assigns you to a course, it will appear here.
                            </div>
                        )}
                    </div>

                    <div className="td-card">
                        <div className="td-card-header-row">
                            <div>
                                <h3>My students</h3>
                                <p style={{ margin: "2px 0 16px" }}>
                                    Across all your courses
                                </p>
                            </div>

                            <span
                                className="section-link"
                                onClick={() => navigate("/trainer/today")}
                            >
                                View today's present students →
                            </span>
                        </div>

                        <table>
                            <thead>
                                <tr>
                                    <th>Student</th>
                                    <th>Course</th>
                                    <th>Batch</th>
                                </tr>
                            </thead>

                            <tbody>
                                {students.map((s) => (
                                    <tr key={s._id}>
                                        <td>
                                            <div className="student-name">
                                                <span className="student-avatar">
                                                    {getInitials(s.user?.name)}
                                                </span>
                                                {s.user?.name || "-"}
                                            </div>
                                        </td>

                                        <td className="cell-muted">
                                            {s.course?.courseName || "-"}
                                        </td>
                                        <td className="cell-mono">
                                            {typeof s.batch === "object"
                                                ? s.batch?.batchName || "-"
                                                : s.batch || "-"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>

                        {students.length === 0 && (
                            <div className="empty-state">
                                <strong>No students assigned yet</strong>
                                Students enrolled in your courses will appear here.
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    </div>
    );
}