import { Routes, Route } from "react-router-dom";
import { TrainerSidebarProvider } from "../context/TrainerSidebarContext";

//Trainer Pages

import TrainerDashboard from "../pages/Trainer/TrainerDashboard";
import TodaysStudents from "../pages/Trainer/TodayStudent";
import Task from "../pages/Trainer/Task";
import TakeAttendance from "../pages/Trainer/TakeAttendance";
import Dailylog from "../pages/Trainer/Dailylog";
import TaskBoard from "../pages/Trainer/TaskBoard";

const TrainerRoutes = () => {
  return (
    <TrainerSidebarProvider>
    <Routes>
        <Route path="dashboard" element={<TrainerDashboard />} />
        <Route path="today" element={<TodaysStudents />} />
        <Route path="take-attendance" element={<TakeAttendance />} />
        <Route path="assign-task" element={<Task />} />
        <Route path="daily-log" element={<Dailylog />} />
        <Route path="tasks" element={<TaskBoard />} />
    </Routes>
    </TrainerSidebarProvider>
  );
}

export default TrainerRoutes;
