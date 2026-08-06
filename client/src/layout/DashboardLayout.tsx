// import React, { useState } from "react";
// import { Outlet } from "react-router-dom";
// import { useMediaQuery } from "usehooks-ts";
// import Sidebar from "../components/core/navbar/Sidebar";
// import TopNavbar from "../components/core/navbar/TopNavbar";
// import { topNavItems, bottomNavItems, type NavItem } from "../components/core/navbar/navItems";
// import { useAppSelector } from "@/store/hooks";

// const DashboardLayout: React.FC = () => {
//   const { permissions } = useAppSelector((state) => state.auth);
//   const [isSidebarOpen, setIsSidebarOpen] = useState(true);
//   const isLargeScreen = useMediaQuery("(min-width: 768px)");

//   // Filter the topNavItems and bottomNavItems based on the permissions users have
//   const filterNavItemsByPermissions = (items: NavItem[]): NavItem[] => {
//     return items.filter((item: NavItem) => {
//       // If item has no permissions property or empty permissions array, show it (no permission required)
//       const itemPermissions = item.permissions;
//       if (!itemPermissions || itemPermissions.length === 0) {
//         return true;
//       }

//       // If user has no permissions, hide items that require permissions
//       if (!permissions || permissions.length === 0) {
//         return false;
//       }

//       // Otherwise, check if user has at least one of the required permissions
//       return itemPermissions.some((p: string) => permissions.includes("super-admin") || permissions.includes(p));
//     });
//   };

//   const filteredTopNavItems = filterNavItemsByPermissions(topNavItems);
//   const filteredBottomNavItems = filterNavItemsByPermissions(bottomNavItems);

//   return (
//     <div className="min-h-dvh w-full relative overflow-x-hidden overflow-y-auto bg-coolGrey-50">
//       {isLargeScreen ? (
//         <Sidebar
//           isOpen={isSidebarOpen}
//           setIsOpen={setIsSidebarOpen}
//           topNavItems={filteredTopNavItems}
//           bottomNavItems={filteredBottomNavItems}
//           className="hidden md:flex"
//         />
//       ) : (
//         <TopNavbar
//           topNavItems={filteredTopNavItems}
//           bottomNavItems={filteredBottomNavItems}
//           className="md:hidden"
//         />
//       )}
//       <main
//         className={`transition-all duration-300 ease-in-out relative z-10 min-h-[calc(100dvh-4rem)] ${
//           isLargeScreen ? (isSidebarOpen ? "md:ml-64" : "md:ml-24") : ""
//         }`}
//       >
//         {/* <div className="rounded-2xl min-h-[calc(100dvh-5rem)] md:min-h-[calc(100dvh-5rem)]"> */}
//           <Outlet />
//         {/* </div> */}
//       </main>
//     </div>
//   );
// };

// export default DashboardLayout;


import React, { useState } from "react";
import { Outlet } from "react-router-dom";
import { useMediaQuery } from "usehooks-ts";
import Sidebar from "../components/core/navbar/Sidebar";
import { Navbar } from "../components/core/navbar/Navbar";
import { topNavItems, bottomNavItems, type NavItem } from "../components/core/navbar/navItems";
import { useAppSelector } from "@/store/hooks";
import { isSalesDepartment } from "@/utils/salesDepartment";

const DashboardLayout: React.FC = () => {
  const { permissions, user } = useAppSelector((state) => state.auth);
  const isSuperAdmin = user?.role === "super_admin" || permissions?.includes("*");
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const isLargeScreen = useMediaQuery("(min-width: 768px)");

  const filterNavItemsByPermissions = (items: NavItem[]): NavItem[] => {
    return items.filter((item: NavItem) => {
      if (item.hideForRoles?.includes(user?.role ?? "")) {
        return false;
      }

      if (item.roles && !item.roles.includes(user?.role ?? "")) {
        return false;
      }

      if (isSuperAdmin) return true;

      if (item.departments?.length) {
        const allowedForDepartment = item.departments.some((department) => {
          if (department === "sales") {
            return isSalesDepartment(user?.department);
          }

          return String(user?.department || "").trim().toLowerCase() === department.toLowerCase();
        });

        if (!allowedForDepartment) {
          return false;
        }
      }

      const itemPermissions = item.permissions;
      if (!itemPermissions || itemPermissions.length === 0) return true;
      if (!permissions || permissions.length === 0) return false;
      return itemPermissions.some((p: string) => permissions.includes(p));
    });
  };

  const filteredTopNavItems = filterNavItemsByPermissions(topNavItems);
  const filteredBottomNavItems = filterNavItemsByPermissions(bottomNavItems);

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-neutral-50 dark:bg-neutral-dark-50">
      {isLargeScreen ? (
        <Sidebar
          isOpen={isSidebarOpen}
          setIsOpen={setIsSidebarOpen}
          topNavItems={filteredTopNavItems}
          bottomNavItems={filteredBottomNavItems}
          className="hidden md:flex"
        />
      ) : (
        <>
          {isMobileMenuOpen && (
            <div
              className="fixed inset-0 bg-black/50 z-40"
              onClick={() => setIsMobileMenuOpen(false)}
            />
          )}
          <div className={`fixed left-0 top-0 h-full w-64 z-50 transition-transform duration-300 ease-in-out ${
            isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}>
            <Sidebar
              isOpen={true}
              setIsOpen={() => setIsMobileMenuOpen(false)}
              topNavItems={filteredTopNavItems}
              bottomNavItems={filteredBottomNavItems}
              isMobile={true}
            />
          </div>
        </>
      )}
      <main
        className={`relative z-10 h-dvh transition-all duration-300 ease-in-out ${
          isLargeScreen ? (isSidebarOpen ? "md:ml-64" : "md:ml-24") : ""
        }`}
      >
        <div className="flex h-full flex-col gap-3 p-3">
          <div className="shrink-0">
            <Navbar onMobileMenuToggle={() => setIsMobileMenuOpen((p) => !p)} />
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto hide-scrollbar pb-1">
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
};

export default DashboardLayout;
