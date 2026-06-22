import React, { useState } from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";
import Footer from "./Footer";

function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [hover, setHover] = useState(false);

  const expanded = hover || !collapsed;
  const sidebarWidth = expanded ? "ml-[275px]" : "ml-20";

  return (
    <div className="flex h-screen overflow-hidden bg-gray-200">
      {/* Sidebar */}
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        hover={hover}
        setHover={setHover}
      />

      {/* Main Content */}
      <div
        className={`flex flex-col h-full transition-all duration-300 ${sidebarWidth} w-full`}
      >
        <Header />
        <main className="flex-1 bg-gray-50 flex flex-col min-h-0 overflow-hidden">{children}</main>
        <Footer />
      </div>
    </div>
  );
}

export default Layout;
