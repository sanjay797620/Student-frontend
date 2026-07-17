import React from "react";
import "../styles/Sidebar.css";
import { useNavigate, useLocation } from "react-router-dom";
import { useSidebar } from "../context/SidebarContext";

import {
  FaTachometerAlt,
  FaUserGraduate,
  FaBook,
  FaChalkboardTeacher,
  FaUserTie,
  FaChartBar,
  FaSignOutAlt,
} from "react-icons/fa";

const menuItems = [
  { label: "Dashboard", icon: <FaTachometerAlt />, path: "/admin/dashboard" },
  { label: "Manage Students", icon: <FaUserGraduate />, path: "/admin/students" },
  { label: "Manage Courses", icon: <FaBook />, path: "/admin/courses" },
  { label: "Manage Trainers", icon: <FaChalkboardTeacher />, path: "/admin/trainers" },
  { label: "Manage Counsellors", icon: <FaUserTie />, path: "/admin/counsellors" },
  { label: "Reports", icon: <FaChartBar />, path: "/admin/reports" },
];

export default function Sidebar() {
  const { collapsed, setCollapsed, mobileOpen, setMobileOpen } = useSidebar();
  const navigate = useNavigate();
  const location = useLocation();

  const handleNavigate = (e, path) => {
    e.stopPropagation();
    navigate(path);
    setMobileOpen(false);
  };

  const handleLogout = (e) => {
    e.stopPropagation();
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("name");
    navigate("/");
    setMobileOpen(false);
  };

  return (
    <>
      {/* Mobile backdrop */}
      {mobileOpen && (
        <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />
      )}

      <div
        className={`sidebar ${collapsed ? "collapsed" : ""} ${
          mobileOpen ? "mobile-open" : ""
        }`}
      >
        <div className="sidebar-header">
          {!collapsed && <h2 className="logo">Admin Panel</h2>}
          <button
            type="button"
            className={`hamburger ${collapsed ? "" : "open"}`}
            onClick={() => setCollapsed((prev) => !prev)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
          >
            <span></span>
            <span></span>
            <span></span>
          </button>
        </div>

        <ul className="menu">
          {menuItems.map((item) => (
            <li
              key={item.label}
              className={location.pathname === item.path ? "active" : ""}
              onClick={(e) => handleNavigate(e, item.path)}
              title={collapsed ? item.label : undefined}
            >
              <span className="menu-icon">{item.icon}</span>
              {!collapsed && <span className="menu-label">{item.label}</span>}
            </li>
          ))}
        </ul>

        <div className="sidebar-footer">
          <button
            type="button"
            className="logout-btn"
            onClick={handleLogout}
            title={collapsed ? "Logout" : undefined}
          >
            <span className="menu-icon">
              <FaSignOutAlt />
            </span>
            {!collapsed && <span className="menu-label">Logout</span>}
          </button>
        </div>
      </div>
      </>
  );
}