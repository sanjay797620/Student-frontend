import React from "react";
import "../styles/Sidebar.css";
import { useNavigate, useLocation } from "react-router-dom";
import { useTrainerSidebar } from "../context/TrainerSidebarContext";

import {
  FaTachometerAlt,
  FaUserFriends,
  FaClipboardList,
  FaTasks,
  FaChartLine,
  FaSignOutAlt,
} from "react-icons/fa";

const menuItems = [
  { label: "Dashboard", icon: <FaTachometerAlt />, path: "/trainer/dashboard" },
  { label: "Today's Students", icon: <FaUserFriends />, path: "/trainer/today" },
  { label: "Daily Log", icon: <FaClipboardList />, path: "/trainer/daily-log" },
  { label: "Assign Task", icon: <FaTasks />, path: "/trainer/assign-task" },
  { label: "Task Board", icon: <FaChartLine />, path: "/trainer/tasks" },
];

export default function TrainerSidebar() {
  const { collapsed, setCollapsed, mobileOpen, setMobileOpen } = useTrainerSidebar();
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
      {mobileOpen && (
        <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />
      )}

      <div
        className={`sidebar ${collapsed ? "collapsed" : ""} ${
          mobileOpen ? "mobile-open" : ""
        }`}
      >
        <div className="sidebar-header">
          {!collapsed && <h2 className="logo">Trainer Panel</h2>}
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
              key={item.path}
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