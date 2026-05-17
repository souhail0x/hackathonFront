import React from 'react';
import TopAppBar from './TopAppBar';
import SideNavBar from './SideNavBar';

const Layout = ({ children }) => {
  return (
    <div className="min-h-screen bg-background text-on-surface">
      <TopAppBar />
      <div className="flex">
        <SideNavBar />
        <main className="ml-64 mt-16 p-xl flex-1 max-w-7xl mx-auto space-y-section overflow-y-auto custom-scrollbar">
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
