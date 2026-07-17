import React, { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import BackButton from "../../components/BackButton";
import API from "../../services/api";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "../../styles/Comman.css";
import "../../styles/ManageCourses.css";

const initialForm = {
  courseName: "",
  courseCode: "",
  duration: "",
  fee: "",
  description: "",
  syllabus: "",
  trainer: "",
};

export default function ManageCourses() {
  const [courses, setCourses] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState(initialForm);

  useEffect(() => {
    fetchCourses();
    fetchTrainers();
    fetchStudents();
  }, []);

  const fetchCourses = async () => {
    try {
      setLoading(true);
      const res = await API.get("/courses");
      // handle both formats
      setCourses(res.data?.data || res.data || []);
    } catch (error) {
      console.log("Course Fetch Error:", error);
      toast.error("Failed to load courses");
    } finally {
      setLoading(false);
    }
  };

  const fetchTrainers = async () => {
    try {
      const res = await API.get("/trainers");
      setTrainers(res.data?.data || res.data || []);
    } catch (error) {
      console.log("Trainer Fetch Error:", error);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await API.get("/students");
      setStudents(res.data?.data || res.data || []);
    } catch (error) {
      console.log("Student Fetch Error:", error);
    }
  };

  // Returns how many students are currently enrolled in a given course
  const getEnrolledCount = (courseId) => {
    return students.filter((s) => {
      const sCourseId = s.course?._id || s.course; // supports populated or plain id
      return sCourseId === courseId;
    }).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSaving(true);

    try {
      await API.post("/courses", {
        ...form,
        fee: Number(form.fee),
        trainer: form.trainer || undefined,
      });

      setForm(initialForm);
      fetchCourses();
      toast.success("Course added successfully!");
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.errors?.join(", ") ||
        "Failed to create course";
      setFormError(message);
      toast.error(message);
      console.log("Create Course Error:", error);
    } finally {
      setSaving(false);
    }
  };

  const deleteCourse = async (id) => {
    // Block deletion on the frontend if students are enrolled in this course
    const enrolledCount = getEnrolledCount(id);
    if (enrolledCount > 0) {
      toast.error(
        `Cannot delete this course — ${enrolledCount} student(s) are enrolled in it.`
      );
      return;
    }

    try {
      if (!window.confirm("Are you sure you want to delete this course?")) return;
      await API.delete(`/courses/${id}`);
      fetchCourses();
      toast.success("Course deleted successfully!");
    } catch (error) {
      const message =
        error.response?.data?.message || "Failed to delete course";
      toast.error(message);
      console.log("Delete Course Error:", error);
    }
  };

  return (
    <div className="layout">
      <Sidebar active="Manage Courses" />

      <div className="main">
        <Navbar />

        <div className="page-title-row">
          <BackButton />
          <h2 className="page-title">Course Management</h2>
        </div>

        {/* ADD FORM */}
        <div className="form-box">
          <h3>Add Course</h3>

          {formError && <div className="form-error">{formError}</div>}

          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Course name"
              value={form.courseName}
              onChange={(e) => setForm({ ...form, courseName: e.target.value })}
              required
            />

            <input
              type="text"
              placeholder="Course code (e.g. WEB101)"
              value={form.courseCode}
              onChange={(e) => setForm({ ...form, courseCode: e.target.value })}
              required
            />

            <input
              type="text"
              placeholder="Duration (e.g. 3 months)"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: e.target.value })}
              required
            />

            <input
              type="number"
              placeholder="Fee"
              value={form.fee}
              onChange={(e) => setForm({ ...form, fee: e.target.value })}
              min="0"
              required
            />

            <select
              value={form.trainer}
              onChange={(e) => setForm({ ...form, trainer: e.target.value })}
            >
              <option value="">Select trainer (optional)</option>
              {trainers.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.user?.name || "Unnamed Trainer"}
                </option>
              ))}
            </select>

            <textarea
              placeholder="Description (optional)"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={2}
            />

            <textarea
              placeholder="Syllabus (optional)"
              value={form.syllabus}
              onChange={(e) => setForm({ ...form, syllabus: e.target.value })}
              rows={2}
            />

            <button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Add Course"}
            </button>
          </form>
        </div>

        {/* TABLE */}
        <div className="table-section">
          <h3>All Courses</h3>

          {loading ? (
            <p>Loading...</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Course</th>
                  <th>Code</th>
                  <th>Duration</th>
                  <th>Fee</th>
                  <th>Trainer</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {courses.length > 0 ? (
                  courses.map((c) => {
                    const enrolledCount = getEnrolledCount(c._id);
                    const hasStudents = enrolledCount > 0;

                    return (
                      <tr key={c._id}>
                        <td className="course-name">{c.courseName}</td>

                        <td className="cell-mono">{c.courseCode}</td>

                        <td className="cell-mono">{c.duration}</td>

                        <td className="cell-fees">
                          ₹{Number(c.fee || 0).toLocaleString("en-IN")}
                        </td>

                        <td className="cell-muted">{c.trainer?.user?.name || "-"}</td>
                        <td className="cell-muted">{c.status}</td>

                        <td>
                          <button
                            className="btn-delete"
                            onClick={() => deleteCourse(c._id)}
                            title={
                              hasStudents
                                ? `${enrolledCount} student(s) enrolled — cannot delete`
                                : "Delete course"
                            }
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan="7">No courses found</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
}