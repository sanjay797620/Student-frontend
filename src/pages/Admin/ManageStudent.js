import React, { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import BackButton from "../../components/BackButton";
import API from "../../services/api";
import "../../styles/Comman.css";
import "../../styles/ManageStudents.css";

const BATCHES = ["Morning", "Evening"];

const initialForm = {
  name: "",
  email: "",
  password: "",
  mobile: "",
  studentId: "",
  batch: "",
  counsellor: "",
  gender: "",
  dateOfBirth: "",
  address: "",
  trainer: "",
  course: "",
  qualification: "",
  enrollmentDate: "",
  status: "active",
};

function getInitials(name = "") {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("");
}

function statusClass(status) {
  if (status === "active") return "status-badge status-active";
  if (status === "graduated") return "status-badge status-pending";
  return "status-badge status-inactive";
}

function capitalize(word = "") {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export default function ManageStudents() {
  const [students, setStudents] = useState([]);
  const [counsellors, setCounsellors] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [form, setForm] = useState(initialForm);
  const [tempPasswordInfo, setTempPasswordInfo] = useState(null);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await API.get("/students");
      setStudents(res.data.data || []);
    } catch (err) {
      console.error("Failed to load students", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
    fetchFormOptions();
  }, []);

  const fetchFormOptions = async () => {
    try {
      const [counsellorsRes, trainersRes, coursesRes] = await Promise.all([
        API.get("/counsellors"),
        API.get("/trainers"),
        API.get("/courses"),
      ]);
      setCounsellors(counsellorsRes.data.data || []);
      setTrainers(trainersRes.data.data || []);
      setCourses(coursesRes.data.data || []);
    } catch (err) {
      console.error("Failed to load counsellors/trainers/courses", err);
    }
  };

  const openModal = () => {
    setForm(initialForm);
    setFormError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setFormError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const createStudent = async (e) => {
    e.preventDefault();
    setFormError("");

    const requiredFields = {
      name: "Name",
      email: "Email",
      password: "Password",
      studentId: "Student ID",
      counsellor: "Counsellor",
      gender: "Gender",
      dateOfBirth: "Date of birth",
      address: "Address",
      qualification: "Qualification",
      trainer: "Trainer",
      course: "Course",
    };
    const missing = Object.entries(requiredFields)
      .filter(([key]) => !form[key])
      .map(([, label]) => label);

    if (missing.length > 0) {
      setFormError(`Missing required field(s): ${missing.join(", ")}`);
      return;
    }

    setSaving(true);
    try {
      const res = await API.post("/students", form);
      const created = res.data.data;
      const tempPassword = res.data.tempPassword;

      setStudents((prev) => [created, ...prev]);
      setShowModal(false);

      if (tempPassword) {
        setTempPasswordInfo({ name: created?.user?.name, tempPassword });
      }
    } catch (err) {
      const message =
        err.response?.data?.message ||
        err.response?.data?.errors?.join(", ") ||
        "Failed to create student";
      setFormError(message);
    } finally {
      setSaving(false);
    }
  };

  const deleteStudent = async (id) => {
    if (!window.confirm("Delete this student?")) return;
    try {
      await API.delete(`/students/${id}`);
      setStudents((prev) => prev.filter((s) => s._id !== id));
    } catch (err) {
      console.error("Failed to delete student", err);
    }
  };

  const markAttendance = (id) => {
    console.log("Mark attendance for", id);
  };

  return (
    <div className="layout">
      <Sidebar active="Manage Students" />

      <div className="main">
        <Navbar />

        <div className="page-header">
          <div className="page-header-left">
            <BackButton />
            <h2 className="page-title">Manage Students</h2>
          </div>
          <button className="btn-primary" onClick={openModal}>
            + Add Student
          </button>
        </div>

        {tempPasswordInfo && (
          <div className="form-error" style={{ background: "#eefbf0", color: "#166534" }}>
            Student created. Temporary password for {tempPasswordInfo.name || "the new student"}:{" "}
            <strong>{tempPasswordInfo.tempPassword}</strong>
            <button
              type="button"
              onClick={() => setTempPasswordInfo(null)}
              style={{ marginLeft: 8 }}
            >
              Dismiss
            </button>
          </div>
        )}

        <div className="table-section">
          {loading ? (
            <p>Loading...</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>Status</th>
                  <th>Counsellor</th>
                  <th>Trainer</th>
                  <th>Course</th>
                  <th>Batch</th>
                  <th>Enrollment Date</th>
                  <th>Student ID</th>
                  <th>Attendance</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {students.length > 0 ? (
                  students.map((s) => (
                    <tr key={s._id}>
                      <td>
                        <div className="student-name">
                          <span className="student-avatar">
                            {getInitials(s.user?.name)}
                          </span>
                          {s.user?.name}
                        </div>
                      </td>

                      <td className="cell-muted">{s.user?.email}</td>
                      <td className="cell-muted">{s.user?.mobile}</td>

                      <td>
                        <span className={statusClass(s.status)}>{capitalize(s.status)}</span>
                      </td>

                      <td>{s.counsellor?.user?.name || "-"}</td>

                      <td>{s.trainer?.user?.name || "-"}</td>

                      <td>{s.course?.courseName || "-"}</td>

                      <td className="cell-mono">{s.batch || "-"}</td>

                      <td className="cell-mono">
                        {s.enrollmentDate
                          ? new Date(s.enrollmentDate).toLocaleDateString()
                          : "-"}
                      </td>

                      <td className="cell-mono">{s.studentId || "-"}</td>

                      <td>
                        <button
                          className="btn-attendance"
                          onClick={() => markAttendance(s._id)}
                        >
                          Mark
                        </button>
                      </td>

                      <td>
                        <button
                          className="btn-delete"
                          onClick={() => deleteStudent(s._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="12">
                      <div className="empty-state">
                        <strong>No students yet</strong>
                        <span>Click "Add Student" to create the first one.</span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>Add Student</h3>
              <button className="modal-close" onClick={closeModal}>
                ×
              </button>
            </div>

            <form onSubmit={createStudent} className="modal-form">
              {formError && <div className="form-error">{formError}</div>}

              <div className="form-row">
                <label>Name *</label>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Full name"
                />
              </div>

              <div className="form-row">
                <label>Email *</label>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  placeholder="student@example.com"
                />
              </div>

              <div className="form-row">
                <label>Password *</label>
                <input
                  type="password"
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Set a login password"
                  minLength={6}
                />
              </div>

              <div className="form-row">
                <label>Mobile</label>
                <input
                  type="text"
                  name="mobile"
                  value={form.mobile}
                  onChange={handleChange}
                  placeholder="Mobile number"
                />
              </div>

              <div className="form-row">
                <label>Student ID *</label>
                <input
                  type="text"
                  name="studentId"
                  value={form.studentId}
                  onChange={handleChange}
                  placeholder="e.g. STU-1024"
                />
              </div>

              <div className="form-row">
                <label>Status</label>
                <select name="status" value={form.status} onChange={handleChange}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="graduated">Graduated</option>
                  <option value="dropped">Dropped</option>
                </select>
              </div>

              <div className="form-row">
                <label>Gender *</label>
                <select name="gender" value={form.gender} onChange={handleChange}>
                  <option value="">Select gender</option>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div className="form-row">
                <label>Date of Birth *</label>
                <input
                  type="date"
                  name="dateOfBirth"
                  value={form.dateOfBirth}
                  onChange={handleChange}
                />
              </div>

              <div className="form-row">
                <label>Address *</label>
                <input
                  type="text"
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="Address"
                />
              </div>

              <div className="form-row">
                <label>Qualification *</label>
                <input
                  type="text"
                  name="qualification"
                  value={form.qualification}
                  onChange={handleChange}
                  placeholder="e.g. B.Tech"
                />
              </div>

              <div className="form-row">
                <label>Enrollment Date</label>
                <input
                  type="date"
                  name="enrollmentDate"
                  value={form.enrollmentDate}
                  onChange={handleChange}
                />
              </div>

              <div className="form-row">
                <label>Counsellor *</label>
                <select name="counsellor" value={form.counsellor} onChange={handleChange}>
                  <option value="">Select counsellor</option>
                  {counsellors.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.user?.name || c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <label>Course *</label>
                <select name="course" value={form.course} onChange={handleChange}>
                  <option value="">Select course</option>
                  {courses.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.courseName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <label>Trainer *</label>
                <select name="trainer" value={form.trainer} onChange={handleChange}>
                  <option value="">Select trainer</option>
                  {trainers.map((t) => (
                    <option key={t._id} value={t._id}>
                      {t.user?.name || t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <label>Batch</label>
                <select name="batch" value={form.batch} onChange={handleChange}>
                  <option value="">Select batch</option>
                  {BATCHES.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={closeModal}
                  disabled={saving}
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary" disabled={saving}>
                  {saving ? "Saving..." : "Save Student"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}