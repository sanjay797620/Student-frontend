import React, { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import BackButton from "../../components/BackButton";
import API from "../../services/api";
import "../../styles/Comman.css";
import "../../styles/ManageCounsellors.css";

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
  password: "",
  mobile: "",
  employeeId: "",
  department: "",
};

export default function ManageCounsellors() {
  const [counsellors, setCounsellors] = useState([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState(false);
  const [tempPasswordInfo, setTempPasswordInfo] = useState(null);

  useEffect(() => {
    fetchCounsellors();
  }, []);

  const fetchCounsellors = async () => {
    try {
      setLoading(true);
      const res = await API.get("/counsellors");
      // handle both formats
      setCounsellors(res.data?.data || res.data || []);
    } catch (error) {
      console.log("Fetch Error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess(false);
    setSaving(true);

    try {
      const res = await API.post("/counsellors", form);

      const created = res.data?.data;
      const tempPassword = res.data?.credentials?.temporaryPassword;

      setForm(EMPTY_FORM);
      setFormSuccess(true);
      fetchCounsellors();

      if (tempPassword) {
        setTempPasswordInfo({
          name: created?.user?.name,
          email: created?.user?.email,
          tempPassword,
        });
      }
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.errors?.join(", ") ||
        "Failed to create counsellor";
      setFormError(message);
      console.log("Create Error:", error);
    } finally {
      setSaving(false);
    }
  };

  const deleteCounsellor = async (id) => {
    try {
      if (!window.confirm("Are you sure you want to delete?")) return;

      await API.delete(`/counsellors/${id}`);
      fetchCounsellors();
    } catch (error) {
      console.log("Delete Error:", error);
    }
  };

  return (
    <div className="layout">
      <Sidebar active="Manage Counsellors" />

      <div className="main">
        <Navbar />

        <div className="page-title-row">
          <BackButton />
          <h2 className="page-title">Counsellor Management</h2>
        </div>

        {tempPasswordInfo && (
          <div className="form-error" style={{ background: "#eefbf0", color: "#166534" }}>
            Counsellor created. Temporary password for {tempPasswordInfo.name || "the new counsellor"}:{" "}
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

        {/* ADD FORM */}
        <div className="form-box">
          <h3>Add Counsellor</h3>

          {formSuccess && (
            <div className="form-banner success">Counsellor added successfully.</div>
          )}
          {formError && <div className="form-error">{formError}</div>}

          <form onSubmit={handleSubmit}>
            <input
              type="text"
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />

            <input
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              required
            />

            <input
              type="password"
              placeholder="Set a login password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              required
              minLength={6}
            />

            <input
              type="tel"
              placeholder="10-digit mobile number"
              value={form.mobile}
              onChange={(e) => setForm({ ...form, mobile: e.target.value })}
              pattern="[0-9]{10}"
              title="Enter a 10-digit mobile number"
              required
            />

            <input
              type="text"
              placeholder="Employee ID (e.g. EMP-014)"
              value={form.employeeId}
              onChange={(e) => setForm({ ...form, employeeId: e.target.value })}
              required
            />

            <input
              type="text"
              placeholder="Department (e.g. Admissions)"
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              required
            />

            <button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Add Counsellor"}
            </button>
          </form>
        </div>

        {/* TABLE */}
        <div className="table-section">
          <h3>All Counsellors</h3>

          {loading ? (
            <p>Loading...</p>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Mobile</th>
                  <th>Employee ID</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {counsellors.length > 0 ? (
                  counsellors.map((c) => (
                    <tr key={c._id}>
                      <td>
                        <div className="counsellor-name">
                          <span className="counsellor-avatar">
                            {getInitials(c.user?.name)}
                          </span>
                          {c.user?.name || "—"}
                        </div>
                      </td>

                      <td className="cell-muted">{c.user?.email || "—"}</td>
                      <td className="cell-muted">{c.user?.mobile || "—"}</td>
                      <td className="cell-mono">{c.employeeId || "-"}</td>
                      <td className="cell-muted">{c.department || "-"}</td>
                      <td className="cell-muted">{c.status || "-"}</td>

                      <td>
                        <button
                          className="btn-delete"
                          onClick={() => deleteCounsellor(c._id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="7">No counsellors found</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}