import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  LogOut,
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearAuth } from "@/store/authSlice";
import { useLogoutMutation } from "@/services/operations/authAPI";
import { type NavItem } from "./navItems";
import Logo from "../../common/Logo";
import favicon from "@/assets/favicon.svg";

interface SidebarProps {
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
  topNavItems: NavItem[];
  bottomNavItems: NavItem[];
  className?: string;
  isMobile?: boolean;
}

const Sidebar: React.FC<SidebarProps> = ({
  isOpen,
  setIsOpen,
  topNavItems,
  className,
  isMobile = false,
}) => {
  const [activeItem, setActiveItem] = useState("");
  const { token } = useAppSelector((state) => state.auth);
  const currentUserRole = useAppSelector((state) => state.auth.user?.role ?? null);
  const authPermissions = useAppSelector((state) =>
    state.auth.permissions ?? state.auth.user?.permissions ?? [],
  );
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const logoutMutation = useLogoutMutation();

  const toggleSidebar = () => setIsOpen(!isOpen);

  const handleItemClick = (itemName: string) => {
    setActiveItem(activeItem === itemName ? "" : itemName);
  };

  const handleLogout = () => {
    if (logoutMutation.isPending) return;
    if (token) {
      logoutMutation.mutate();
      return;
    }
    dispatch(clearAuth());
    navigate("/");
  };

  const canViewItem = (permissions?: string[]) => {
    if (!permissions || permissions.length === 0) return true;
    if (authPermissions.includes("*")) return true;

    const accessPermissions = permissions.filter((permission) => !permission.startsWith("module:"));
    const permissionsToCheck = accessPermissions.length > 0 ? accessPermissions : permissions;
    return permissionsToCheck.some((permission) => authPermissions.includes(permission));
  };

  const renderNavItems = (items: NavItem[]) => {
    const visibleItems = items.filter((item) => {
      // Role-based hide
      if (item.hideForRoles?.includes(String(currentUserRole ?? ""))) return false;
      // Role-based show
      if (item.roles && !item.roles.includes(String(currentUserRole ?? ""))) return false;
      return canViewItem(item.permissions);
    });

    // Group items by group property (if exists)
    const groupedItems = visibleItems.reduce(
      (acc, item) => {
        const group = (item as NavItem & { group?: string }).group || "default";
        if (!acc[group]) acc[group] = [];
        acc[group].push(item);
        return acc;
      },
      {} as Record<string, NavItem[]>,
    );

    return (
      <>
        {Object.entries(groupedItems).map(([groupName, groupItems]) => (
          <div key={groupName} className="space-y-1">
            {/* Group header - only show if group is not 'default' and sidebar is open */}
            {groupName !== "default" && isOpen && (
              <div className="px-3 py-2 mt-2 first:mt-0">
                <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                  {groupName}
                </span>
              </div>
            )}
            {groupItems.map((item) => (
              <div key={item.name}>
                {item.children ? (
                  <>
                    <button
                      onClick={() => handleItemClick(item.name)}
                      className={`flex items-center w-full ${
                        isOpen ? "p-3" : "p-2 justify-center"
                      } rounded-lg hover:bg-brand-500/10 dark:hover:bg-brand-500/20 transition-all duration-300`}
                    >
                      <item.icon
                        className={`w-5 h-5 shrink-0 ${
                          isOpen ? "mr-3" : "mx-auto"
                        }`}
                      />
                      {isOpen && (
                        <div className="w-full  items-center justify-between hi">
                          <span className="text-sm">{item.name}</span>
                          {activeItem === item.name ? (
                            <ChevronUp className="w-4 h-4 shrink-0" />
                          ) : (
                            <ChevronDown className="w-4 h-4 shrink-0" />
                          )}
                        </div>
                      )}
                    </button>
                    {isOpen && activeItem === item.name && (
                      <div className="ml-2 my-1 flex flex-col gap-1 border-l-2 border-brand-500/20 dark:border-brand-400/20 pl-3">
                        {item.children.map((child) => (
                          <NavLink
                            key={child.name}
                            to={child.path}
                            onClick={() => isMobile && setIsOpen(false)}
                            className={({ isActive }) =>
                              `flex items-center w-full p-2.5 rounded-lg text-sm ${
                                isActive
                                  ? "bg-[#E97124] text-white font-semibold shadow-md"
                                  : "hover:bg-brand-500/10 dark:hover:bg-brand-500/20"
                              } transition-all duration-300`
                            }
                          >
                            {({ isActive }) => (
                              <>
                                <child.icon
                                  className={`w-4 h-4 mr-2.5 shrink-0 ${isActive ? "!text-white" : ""}`}
                                />
                                <span className="truncate">{child.name}</span>
                              </>
                            )}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </>
                ) : (
                  <NavLink
                    to={item.path}
                    onClick={() => isMobile && setIsOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center w-full p-3 ${
                        isOpen ? "" : "justify-center"
                      } rounded-lg text-sm ${
                        isActive
                          ? "bg-[#E97124] text-white font-semibold shadow-md"
                          : "hover:bg-brand-500/10 dark:hover:bg-brand-500/20"
                      } transition-all duration-300`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <item.icon
                          className={`w-5 h-5 shrink-0 transition-all duration-200 ${
                            isOpen ? "mr-3" : ""
                          } ${isActive ? "!text-white" : ""}`}
                        />
                        {isOpen && (
                          <span className="truncate">{item.name}</span>
                        )}
                      </>
                    )}
                  </NavLink>
                )}
              </div>
            ))}
          </div>
        ))}
      </>
    );
  };

  return (
    <div
      className={`fixed z-10 top-0 h-dvh text-sm
      transition-all duration-200 ease-in-out
      ${isOpen ? "w-64" : "w-24"}
      flex flex-col gap-3 p-3 overflow-visible ${className || ""}`}
    >
      {/* Box 1: Logo */}
        <div
          className={`bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-[0_2px_8px_0_rgba(0,0,0,0.06)] dark:shadow-[0_2px_12px_0_rgba(0,0,0,0.4)] rounded-xl flex items-center justify-between relative overflow-visible ${isOpen ? "p-4" : "p-0"}`}
        >
          <div
            className={`flex items-center ${isOpen ? "w-full" : "w-full justify-center"}`}
          >
            {isOpen ? (
              <Logo className="h-8 w-auto" alt="Logo" />
            ) : (
              <img
                src={favicon}
                alt="Favicon"
                className="h-16 w-[3rem] object-fill cursor-pointer"
                onClick={() => navigate("/dashboard")}
              />
            )}
          </div>
          <button
            onClick={toggleSidebar}
            className={`p-1.5 rounded-lg transition-all duration-300 shrink-0 ${
              isOpen
                ? "bg-brand-600 text-white dark:text-white"
                : "absolute -right-6 top-1/2 -translate-y-1/2 bg-white text-brand-600 border border-neutral-200 dark:border-neutral-800 dark:bg-neutral-900 dark:text-brand-400 shadow-[0_2px_12px_rgba(0,0,0,0.25)] ring-1 ring-white dark:ring-neutral-900 z-20"
            }`}
          >
            {isOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
          </button>
        </div>

      {/* Box 2: Navigation Items */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-[0_2px_8px_0_rgba(0,0,0,0.06)] dark:shadow-[0_2px_12px_0_rgba(0,0,0,0.4)] rounded-xl p-3 flex-1 overflow-hidden flex flex-col">
        <div className="scrollbar-hide flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:thin] [scrollbar-color:rgba(233,113,36,0.logo4)_transparent] dark:[scrollbar-color:rgba(233,113,36,0.5)_transparent] flex flex-col justify-between">
          <nav className="flex flex-col gap-1 dark:">
            {renderNavItems(topNavItems)}
          </nav>
        </div>
      </div>

      {/* Box 3: User Info */}
      <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 shadow-[0_2px_8px_0_rgba(0,0,0,0.06)] dark:shadow-[0_2px_12px_0_rgba(0,0,0,0.4)] rounded-xl p-4 group relative group/profile overflow-visible">
        <button
          onClick={handleLogout}
          className={`flex items-center w-full  ${isOpen ? "" : "justify-center"} text-red-500 dark:text-red-400  transition-all duration-300 rounded-lg`}
        >
          <LogOut className={`w-5 h-5 shrink-0 ${isOpen ? "mr-3" : ""}`} />
          {isOpen && <span>Logout</span>}
        </button>
      </div>
    </div>
  );
};

export default Sidebar;
