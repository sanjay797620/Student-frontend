import React, { useEffect, useMemo, useState } from "react";
import API from "../../services/api";
import BackButton from "../../components/BackButton";
import "../../styles/CounsellorAll.css";

function unwrap(res) {
  const payload = res?.data;
  return payload?.data !== undefined ? payload.data : payload;
}

function initials(name) {
  if (!name) return "?";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join("");
}

export default function CounsellorCourses() {
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetchCourses();
  }, []);

  const fetchCourses = async () => {
    setLoading(true);
    setError("");

    try {
      const res = await API.get("/courses");
      const data = unwrap(res) || [];
      setCourses(data);
    } catch (err) {
      console.error(err);
      setError("Couldn't load courses. Try refreshing.");
    } finally {
      setLoading(false);
    }
  };

  const filteredCourses = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return courses;

    return courses.filter((c) => {
      return (
        c.courseName?.toLowerCase().includes(term) ||
        c.courseCode?.toLowerCase().includes(term) ||
        c.trainer?.user?.name?.toLowerCase().includes(term)
      );
    });
  }, [courses, search]);

  return (
    <div className="courses-page">
      <div className="dashboard-header">
        <div>
          <div className="title-row">
            <BackButton />
            <h2>Courses ({courses.length})</h2>
          </div>
          <p className="dashboard-subtitle">
            Browse available courses and their assigned trainers.
          </p>
        </div>

        <input
          type="text"
          className="input-search"
          placeholder="Search by name, code, or trainer..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          disabled={loading && courses.length === 0}
        />
      </div>

      {error && <p className="alert-banner">{error}</p>}

      <div className="course-card">
        <table className="courses-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Code</th>
              <th>Duration</th>
              <th>Fee</th>
              <th>Trainer</th>
              <th>Status</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <tr key={`skeleton-${i}`}>
                  <td>
                    <div className="course-name-cell">
                      <span className="skeleton-block skeleton-name" />
                    </div>
                  </td>
                  <td><span className="skeleton-block" style={{ width: "50%" }} /></td>
                  <td><span className="skeleton-block skeleton-duration" /></td>
                  <td><span className="skeleton-block" style={{ width: "45%" }} /></td>
                  <td><span className="skeleton-block" style={{ width: "65%" }} /></td>
                  <td><span className="skeleton-block" style={{ width: "40%" }} /></td>
                </tr>
              ))
            ) : filteredCourses.length > 0 ? (
              filteredCourses.map((c) => (
                <tr key={c._id}>
                  <td data-label="Name">
                    <div className="course-name-cell">
                      <span className="course-avatar">
                        {initials(c.courseName)}
                      </span>
                      {c.courseName}
                    </div>
                  </td>
                  <td data-label="Code">{c.courseCode || "-"}</td>
                  <td data-label="Duration">
                    {c.duration ? (
                      <span className="duration-pill">{c.duration}</span>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td data-label="Fee">
                    {c.fee !== undefined
                      ? `₹${Number(c.fee).toLocaleString("en-IN")}`
                      : "-"}
                  </td>
                  <td data-label="Trainer">{c.trainer?.user?.name || "-"}</td>
                  <td data-label="Status">{c.status || "-"}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan="6" className="table-empty">
                  {search ? `No courses matching "${search}"` : "No courses found"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}