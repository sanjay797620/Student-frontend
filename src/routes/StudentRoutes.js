import { Routes, Route } from "react-router-dom";

// Student Pages
import StudentDashboard from "../pages/Students/StudentDashboard";
import Profile from "../pages/Students/Profile";

const StudentRoutes = () => {
  return (
    <Routes>
      <Route path="dashboard" element={<StudentDashboard />} />
      <Route path="profile" element={<Profile />} />
    </Routes>
  );
};

export default StudentRoutes;