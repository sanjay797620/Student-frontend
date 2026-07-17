import React from "react";
import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./ProtectedRoutes";

import AdminRoutes from "./AdminRoutes";
import CounsellorRoutes from "./CounsellorRoutes";
import TrainerRoutes from "./TrainerRoutes";
import StudentRoutes from "./StudentRoutes";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/register" element={<Register />} />
      <Route path="/" element={<Login />} />

      <Route
        path="/admin/*"
        element={
          <ProtectedRoute roleRequired="admin">
            <AdminRoutes />
          </ProtectedRoute>
        }
      />

      <Route
        path="/counsellor/*"
        element={
          <ProtectedRoute roleRequired="counsellor">
            <CounsellorRoutes />
          </ProtectedRoute>
        }
      />

      <Route
        path="/trainer/*"
        element={
          <ProtectedRoute roleRequired="trainer">
            <TrainerRoutes />
          </ProtectedRoute>
        }
      />

      <Route
        path="/student/*"
        element={
          <ProtectedRoute roleRequired="student">
            <StudentRoutes />
          </ProtectedRoute>
        }
      />
    </Routes>
  );
}