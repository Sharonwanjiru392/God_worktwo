import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';

const MainLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const openSidebar = () => {
    setSidebarOpen(true);
  };

  const closeSidebar = () => {
    setSidebarOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-slate-950">

      <Sidebar
        isOpen={sidebarOpen}
        onClose={closeSidebar}
      />

      <div className="flex-1 min-w-0 flex flex-col">

        <Topbar
          onMenuClick={openSidebar}
        />

        <main className="flex-1 min-w-0 overflow-auto p-3 sm:p-4 lg:p-6">
          <Outlet />
        </main>

      </div>
    </div>
  );
};

export default MainLayout;