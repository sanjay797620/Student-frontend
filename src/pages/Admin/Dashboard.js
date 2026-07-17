import React, { useEffect, useState } from "react";
import Sidebar from "../../components/Sidebar";
import Navbar from "../../components/Navbar";
import "../../styles/Comman.css";
import "../../styles/AdminDashboard.css";
import API from "../../services/api";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const [data, setData] = useState({
    students: 0,
    courses: 0,
    trainers: 0,
    counsellors: 0,
    recent: [],
  });

  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const [
          studentsRes,
          coursesRes,
          trainersRes,
          counsellorsRes,
        ] = await Promise.all([
          API.get("/students"),
          API.get("/courses"),
          API.get("/trainers"),
          API.get("/counsellors"),
        ]);

        const allStudents = studentsRes.data?.data || studentsRes.data || [];

        setData({
          students: allStudents.length || 0,
          courses: coursesRes.data?.data?.length || coursesRes.data.length || 0,
          trainers: trainersRes.data?.data?.length || trainersRes.data.length || 0,
          counsellors: counsellorsRes.data?.data?.length || counsellorsRes.data.length || 0,
          recent: allStudents.slice(0, 5),
        });
      } catch (error) {
        console.log("Dashboard Error:", error);
      }
    };

    fetchDashboard();
  }, []);

  return (
    <div className="layout">
      <Sidebar />

      <div className="main">
        <Navbar />

        <div className="main-content">
          <h2 className="page-title" style={{ margin: "24px 28px 16px" }}>
            Admin Dashboard
          </h2>

          {/* STATS */}
          <div className="cards">
            <div className="card">
              Students <br />
              <span>{data.students}</span>
            </div>

            <div className="card">
              Courses <br />
              <span>{data.courses}</span>
            </div>

            <div className="card">
              Trainers <br />
              <span>{data.trainers}</span>
            </div>

            <div className="card">
              Counsellors <br />
              <span>{data.counsellors}</span>
            </div>
          </div>

          {/* ACTIONS */}
          <div className="actions">
            <div className="action-box">
              <h3>Manage Students</h3>
              <p>Add, edit and manage students</p>
              <button onClick={() => navigate("/admin/students")}>Open</button>
            </div>

            <div className="action-box">
              <h3>Manage Courses</h3>
              <p>Control all courses</p>
              <button onClick={() => navigate("/admin/courses")}>Open</button>
            </div>

            <div className="action-box">
              <h3>Manage Trainers</h3>
              <p>Assign and manage trainers</p>
              <button onClick={() => navigate("/admin/trainers")}>Open</button>
            </div>

            <div className="action-box">
              <h3>Manage Counsellors</h3>
              <p>Handle counsellor data</p>
              <button onClick={() => navigate("/admin/counsellors")}>Open</button>
            </div>

            <div className="action-box">
              <h3>View Reports</h3>
              <p>Check system analytics</p>
              <button onClick={() => navigate("/admin/reports")}>View</button>
            </div>
          </div>

          {/* RECENT STUDENTS */}
          <div className="table-section">
            <h3>Recent Students</h3>

            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Course</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {data.recent.length > 0 ? (
                  data.recent.map((s, i) => (
                    <tr key={s._id || i}>
                      <td>{s.user?.name || "-"}</td>
                      <td>{s.course?.courseName || "-"}</td>
                      <td>{s.status || "-"}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3">No recent students</td>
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