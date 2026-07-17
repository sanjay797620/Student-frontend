import React, { createContext, useContext, useState } from "react";

const TrainerSidebarContext = createContext();

export function TrainerSidebarProvider({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <TrainerSidebarContext.Provider
      value={{ collapsed, setCollapsed, mobileOpen, setMobileOpen }}
    >
      {children}
    </TrainerSidebarContext.Provider>
  );
}

export function useTrainerSidebar() {
  return useContext(TrainerSidebarContext);
}