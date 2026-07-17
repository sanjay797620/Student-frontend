import React from "react";
import { Routes, Route } from "react-router-dom";
import CounsellorSidebar from "../components/CounsellorSidebar";
import Dashboard from "../pages/Counsellor/Couns-Dashboard";
import Courses from "../pages/Counsellor/Couns-Course";
import Students from "../pages/Counsellor/Couns-Student";
import Attendance from "../pages/Counsellor/Couns-Attendance";
import "../styles/CounsellorSidebar.css";


const CounsellorRoutes = () => {
  return (
    <div className="counsellor-layout">
      <CounsellorSidebar />
      <main className="counsellor-content">
        <Routes>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="courses" element={<Courses />} />
          <Route path="students" element={<Students />} />
          <Route path="attendance" element={<Attendance />} />
        </Routes>
      </main>
    </div>
  );
}

export default CounsellorRoutes;