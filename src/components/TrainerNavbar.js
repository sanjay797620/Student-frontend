import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useTrainerSidebar } from "../context/TrainerSidebarContext";
import "../styles/Navbar.css";

function getInitials(name) {
  if (!name) return "T";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join("");
}

export default function TrainerNavbar() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const menuRef = useRef(null);
  const { setMobileOpen } = useTrainerSidebar();

  const trainerName = localStorage.getItem("name") || "Trainer";

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("name");
    navigate("/");
  };

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    function handleEscape(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, []);

  return (
    <div className="navbar">
      <div className="nav-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={() => setMobileOpen(true)}
          aria-label="Open menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>
        <h2>Trainer Dashboard</h2>
      </div>

      <div className="nav-right">

        <div className="profile" ref={menuRef}>
          <button
            type="button"
            className="profile-trigger"
            onClick={() => setOpen((prev) => !prev)}
            aria-haspopup="true"
            aria-expanded={open}
          >
            <div className="profile-avatar" aria-hidden="true">
              {getInitials(trainerName)}
            </div>
            <span className="profile-name">{trainerName}</span>
            <span className={`chevron ${open ? "open" : ""}`} aria-hidden="true">
              ▾
            </span>
          </button>

          {open && (
            <div className="dropdown" role="menu">
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={handleLogout}
              >
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}