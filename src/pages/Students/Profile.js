import React, { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  User,
  Mail,
  Phone,
  IdCard,
  BookOpen,
  Users,
  CalendarDays,
  MapPin,
  GraduationCap,
  ArrowLeft,
} from "lucide-react";
import API from "../../services/api";
import "../../styles/StudentDashboard.css";

function unwrap(res) {
  return res?.data?.data !== undefined ? res.data.data : res?.data;
}

function getInitials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export default function StudentProfile() {
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const profileRes = await API.get("/auth/profile");
      const myUserId = profileRes.data?.data?._id || profileRes.data?._id;

      const studentsRes = await API.get("/students");
      const allStudents = unwrap(studentsRes) || [];
      const myStudent = allStudents.find(
        (s) => String(s.user?._id) === String(myUserId)
      );

      if (!myStudent) {
        setError("Student profile not found for this account.");
        setStudent(null);
        return;
      }

      setStudent(myStudent);
    } catch (err) {
      console.error(err);
      setError("Couldn't load your profile. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  return (
    <div className="student-dashboard">
      <div className="dashboard-header">
        <div>
          <Link to="/student/dashboard" className="btn-refresh" style={{ marginBottom: 12, display: "inline-flex" }}>
            <ArrowLeft size={15} />
            Back to dashboard
          </Link>
          <h1>My Profile</h1>
          <p className="dashboard-subtitle">Your personal and enrollment details.</p>
        </div>
      </div>

      {error && (
        <div className="alert-banner" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="remarks-card">
          <div className="skeleton-block skeleton-remarks" />
        </div>
      ) : student ? (
        <>
          {/* Identity header */}
          <div className="remarks-card" style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span
              className="student-avatar"
              style={{
                width: 56,
                height: 56,
                fontSize: 20,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "50%",
                background: "#e0e7ff",
                color: "#4338ca",
                fontWeight: 600,
              }}
            >
              {getInitials(student.user?.name)}
            </span>
            <div>
              <h2 style={{ margin: 0 }}>{student.user?.name || "-"}</h2>
              <p className="dashboard-subtitle" style={{ margin: 0 }}>
                {student.studentId || "-"} ·{" "}
                <span className={`badge ${student.status === "active" ? "green" : "grey"}`}>
                  {student.status}
                </span>
              </p>
            </div>
          </div>

          {/* Details grid */}
          <div className="stat-grid" style={{ marginTop: 20 }}>
            <div className="stat-card">
              <div className="stat-icon icon-teal">
                <Mail size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-label">Email</span>
                <span className="stat-value" style={{ fontSize: 15 }}>
                  {student.user?.email || "-"}
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon icon-amber">
                <Phone size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-label">Mobile</span>
                <span className="stat-value" style={{ fontSize: 15 }}>
                  {student.user?.mobile || "-"}
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon icon-green">
                <IdCard size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-label">Student ID</span>
                <span className="stat-value" style={{ fontSize: 15 }}>
                  {student.studentId || "-"}
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon icon-teal">
                <BookOpen size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-label">Course</span>
                <span className="stat-value" style={{ fontSize: 15 }}>
                  {student.course?.courseName || "-"}
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon icon-amber">
                <Users size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-label">Trainer</span>
                <span className="stat-value" style={{ fontSize: 15 }}>
                  {student.trainer?.user?.name || "-"}
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon icon-green">
                <Users size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-label">Counsellor</span>
                <span className="stat-value" style={{ fontSize: 15 }}>
                  {student.counsellor?.user?.name || "-"}
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon icon-teal">
                <CalendarDays size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-label">Batch</span>
                <span className="stat-value" style={{ fontSize: 15 }}>
                  {student.batch || "-"}
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon icon-amber">
                <CalendarDays size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-label">Enrollment Date</span>
                <span className="stat-value" style={{ fontSize: 15 }}>
                  {student.enrollmentDate
                    ? new Date(student.enrollmentDate).toLocaleDateString()
                    : "-"}
                </span>
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-icon icon-green">
                <GraduationCap size={20} />
              </div>
              <div className="stat-info">
                <span className="stat-label">Qualification</span>
                <span className="stat-value" style={{ fontSize: 15 }}>
                  {student.qualification || "-"}
                </span>
              </div>
            </div>
          </div>

          {/* Additional details */}
          <div className="remarks-card">
            <div className="remarks-heading">
              <User size={18} />
              <h3>Personal Details</h3>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16 }}>
              <div>
                <p className="stat-label" style={{ marginBottom: 4 }}>Gender</p>
                <p className="remarks-text" style={{ margin: 0, textTransform: "capitalize" }}>
                  {student.gender || "-"}
                </p>
              </div>
              <div>
                <p className="stat-label" style={{ marginBottom: 4 }}>Date of Birth</p>
                <p className="remarks-text" style={{ margin: 0 }}>
                  {student.dateOfBirth
                    ? new Date(student.dateOfBirth).toLocaleDateString()
                    : "-"}
                </p>
              </div>
              <div style={{ gridColumn: "1 / -1" }}>
                <p className="stat-label" style={{ marginBottom: 4 }}>
                  <MapPin size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  Address
                </p>
                <p className="remarks-text" style={{ margin: 0 }}>
                  {student.address || "-"}
                </p>
              </div>
            </div>
          </div>
        </>
      ) : (
        !error && (
          <div className="remarks-card">
            <p className="remarks-empty">No profile data available.</p>
          </div>
        )
      )}
    </div>
  );
}