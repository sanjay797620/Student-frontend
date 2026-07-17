import React, { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import BackButton from "../../components/BackButton";
import API from "../../services/api";
import { toast, ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import "../../styles/Comman.css";
import "../../styles/ManageTrainers.css";

const getInitials = (name = "") =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

const EMPTY_FORM = {
  name: "",
  email: "",
  experience: "",
  mobile: "",
  password: "",
  employeeId: "",
  specialization: "",
};

const normalizeList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.trainers)) return payload.trainers;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.trainers)) return payload.data.trainers;
  if (Array.isArray(payload?.results)) return payload.results;
  if (Array.isArray(payload?.items)) return payload.items;
  console.warn("Unrecognized /trainers response shape, defaulting to []:", payload);
  return [];
};

const normalizeStudentList = (payload) => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.students)) return payload.students;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.data?.students)) return payload.data.students;
  return [];
};

export default function ManageTrainers() {
  const [trainers, setTrainers] = useState([]);
  const [students, setStudents] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState(false);

  const [deletingId, setDeletingId] = useState(null);

  useEffect(() => {
    fetchTrainers();
    fetchStudents();
  }, []);

  const fetchTrainers = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const res = await API.get("/trainers");
      setTrainers(normalizeList(res.data));
    } catch (err) {
      console.error(err);
      setLoadError("Couldn't load trainers. Check your connection and try again.");
      toast.error("Couldn't load trainers.");
      setTrainers([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const res = await API.get("/students");
      setStudents(normalizeStudentList(res.data));
    } catch (err) {
      console.error("Student Fetch Error:", err);
    }
  };

  // A trainer can have multiple courses (t.courses). A student is "assigned"
  // to this trainer if the student's enrolled course is one of this
  // trainer's courses. Handles both populated (`course._id`) and plain id
  // (`course`) shapes on the student record.
  const getAssignedStudentCount = (trainer) => {
    const trainerCourseIds = (trainer.courses || []).map((c) => c._id || c);
    if (trainerCourseIds.length === 0) return 0;

    return students.filter((s) => {
      const sCourseId = s.course?._id || s.course;
      return trainerCourseIds.includes(sCourseId);
    }).length;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError("");
    setFormSuccess(false);
    try {
      await API.post("/trainers", form);

      // Don't guess the POST response shape — re-fetch the real list so the
      // table always renders using the exact same shape/field names as the
      // GET call (which is presumably already correct).
      await fetchTrainers();

      setForm(EMPTY_FORM);
      setFormSuccess(true);
      toast.success("Trainer added successfully!");
    } catch (err) {
      console.error(err);
      const apiErrors = err.response?.data?.errors;
      const message = Array.isArray(apiErrors)
        ? apiErrors.join(", ")
        : err.response?.data?.message ||
        "Couldn't add trainer. Please check the details and try again.";
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  };

  const deleteTrainer = async (trainer) => {
    // Block deletion if any student is currently enrolled in a course
    // taught by this trainer.
    const assignedCount = getAssignedStudentCount(trainer);
    if (assignedCount > 0) {
      toast.error(
        `Cannot delete this trainer — ${assignedCount} student(s) are enrolled in their course(s).`
      );
      return;
    }

    setDeletingId(trainer._id);
    try {
      await API.delete(`/trainers/${trainer._id}`);
      setTrainers((prev) => prev.filter((t) => t._id !== trainer._id));
      toast.success("Trainer deleted successfully!");
    } catch (err) {
      console.error(err);
      const message =
        err.response?.data?.message || "Couldn't delete that trainer. Please try again.";
      setLoadError(message);
      toast.error(message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="layout">
      <Sidebar active="Manage Trainers" />
      <div className="main mtr-page">
        <Navbar />

        <div className="mtr-title-row">
          <BackButton />
          <h2 className="mtr-page-title">Trainer Management</h2>
        </div>

        {/* ADD TRAINER */}
        <div className="mtr-form-box">
          <h3>Add trainer</h3>
          <form className="mtr-form" onSubmit={handleSubmit}>
            {formSuccess && (
              <div className="mtr-form-banner mtr-form-banner--success">
                Trainer added successfully.
              </div>
            )}
            {formError && (
              <div className="mtr-form-banner mtr-form-banner--error">{formError}</div>
            )}

            <div className="mtr-field">
              <label className="mtr-field-label">Name</label>
              <input
                className="mtr-input"
                type="text"
                placeholder="Full name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>

            <div className="mtr-field">
              <label className="mtr-field-label">Email</label>
              <input
                className="mtr-input"
                type="email"
                placeholder="Email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <div className="mtr-field">
              <label className="mtr-field-label">Password</label>
              <input
                className="mtr-input"
                type="password"
                placeholder="Set a login password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required
                minLength={6}
              />
            </div>

            <div className="mtr-field">
              <label className="mtr-field-label">Mobile</label>
              <input
                className="mtr-input"
                type="tel"
                placeholder="10-digit mobile number"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                pattern="[0-9]{10}"
                title="Enter a 10-digit mobile number"
                required
              />
            </div>

            <div className="mtr-field">
              <label className="mtr-field-label">EMP-Id</label>
              <input
                className="mtr-input"
                type="text"
                placeholder="e.g. EMP-014"
                value={form.employeeId}
                onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
                required
              />
            </div>

            <div className="mtr-field">
              <label className="mtr-field-label">Specialization</label>
              <input
                className="mtr-input"
                type="text"
                placeholder="e.g. Full Stack Development"
                value={form.specialization}
                onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                required
              />
            </div>

            <div className="mtr-field">
              <label className="mtr-field-label">Experience (years)</label>
              <input
                className="mtr-input"
                type="number"
                placeholder="e.g. 3"
                value={form.experience}
                onChange={(e) => setForm({ ...form, experience: e.target.value })}
                min="0"
                step="1"
                required
              />
            </div>

            <button className="mtr-submit-btn" type="submit" disabled={submitting}>
              {submitting ? "Adding..." : "Add trainer"}
            </button>
          </form>
        </div>

        {/* TRAINER TABLE */}
        <div className="mtr-table-section">
          <h3>All trainers</h3>

          {loadError && <div className="mtr-table-banner">{loadError}</div>}

          <table className="mtr-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Mobile</th>
                <th>Specialization</th>
                <th>Courses</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {loading &&
                [1, 2, 3].map((i) => (
                  <tr className="mtr-skeleton-row" key={i}>
                    <td colSpan="6">
                      <div className="mtr-skeleton-bar" style={{ width: "100%" }} />
                    </td>
                  </tr>
                ))}

              {!loading &&
                Array.isArray(trainers) &&
                trainers.map((t) => {
                  // Once the backend populates the `user` reference, name/
                  // email/mobile live under t.user. Falling back to a flat
                  // t.name etc. too, in case the shape changes later.
                  const person = t.user || t;
                  const assignedCount = getAssignedStudentCount(t);

                  return (
                    <tr key={t._id}>
                      <td>
                        <div className="mtr-trainer-name">
                          <span className="mtr-avatar">{getInitials(person.name)}</span>
                          {person.name || "—"}
                        </div>
                      </td>
                      <td className="mtr-cell-muted">{person.email || "—"}</td>
                      <td className="mtr-cell-muted">
                        {person.mobile || person.mobileNumber || person.phone || "—"}
                      </td>
                      <td>
                        {t.specialization ? (
                          <span className="mtr-tag mtr-tag--expertise">
                            {t.specialization}
                          </span>
                        ) : (
                          <span className="mtr-tag--none">None</span>
                        )}
                      </td>
                      <td>
                        {t.courses?.length ? (
                          <div className="mtr-tag-list">
                            {t.courses.map((c) => (
                              <span
                                key={c._id || c.courseName}
                                className="mtr-tag mtr-tag--course"
                              >
                                {c.courseName}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="mtr-tag--none">None</span>
                        )}
                      </td>
                      <td>
                        <button
                          className="mtr-btn-delete"
                          onClick={() => deleteTrainer(t)}
                          disabled={deletingId === t._id}
                          title={
                            assignedCount > 0
                              ? `${assignedCount} student(s) enrolled — cannot delete`
                              : "Delete trainer"
                          }
                        >
                          {deletingId === t._id ? "Deleting..." : "Delete"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>

          {!loading && !loadError && trainers.length === 0 && (
            <div className="mtr-empty-state">
              <strong>No trainers yet</strong>
              Add a trainer above to see them listed here.
            </div>
          )}
        </div>
      </div>

      <ToastContainer position="top-right" autoClose={3000} />
    </div>
  );
}