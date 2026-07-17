import { Routes, Route } from "react-router-dom";
import { SidebarProvider } from "../context/SidebarContext";

// Admin Pages
import Dashboard from "../pages/Admin/Dashboard";
import ManageStudents from "../pages/Admin/ManageStudent";
import ManageCourses from "../pages/Admin/ManageCourse";
import ManageTrainers from "../pages/Admin/ManageTrainers";
import ManageCounsellors from "../pages/Admin/ManageCounsellors";
import Reports from "../pages/Admin/Reports";

const AdminRoutes = () => {
  return (
    <SidebarProvider>
      <Routes>
        <Route index element={<Dashboard />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="students" element={<ManageStudents />} />
        <Route path="courses" element={<ManageCourses />} />
        <Route path="trainers" element={<ManageTrainers />} />
        <Route path="counsellors" element={<ManageCounsellors />} />
        <Route path="reports" element={<Reports />} />
      </Routes>
    </SidebarProvider>
  );
};

export default AdminRoutes;