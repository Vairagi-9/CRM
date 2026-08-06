import React, { useState, useEffect, useRef } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { Menu, X, LogOut, Palette, User, ChevronDown, ChevronUp, KeyRound } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearAuth } from "@/store/authSlice";
import { type NavItem } from "./navItems";
import Logo from "../../common/Logo";
import ThemeToggle from "../../common/ThemeToggle";
import { useLogoutMutation } from "@/services/operations/authAPI";
import { useResetPasswordEmailFlow } from "@/hooks/useResetPasswordEmailFlow";


interface TopNavbarProps {
  topNavItems: NavItem[];
  bottomNavItems: NavItem[];
  className?: string;
}

const TopNavbar: React.FC<TopNavbarProps> = ({
  topNavItems,
  bottomNavItems,
  className,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeItem, setActiveItem] = useState("");
  const { user, token } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const logoutMutation = useLogoutMutation();
  // const { mutate: logout } = useLogoutMutation();
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const {
    triggerResetPasswordEmail,
    isSending: isSendingResetPasswordEmail,
    resetPasswordDialog,
  } = useResetPasswordEmailFlow(() => {
    handleNavLinkClick();
  });

  const toggleMenu = () => setIsMenuOpen(!isMenuOpen);

  const handleItemClick = (itemName: string) => {
    setActiveItem(activeItem === itemName ? "" : itemName);
  };

  const handleNavLinkClick = () => {
    setIsMenuOpen(false);
    setActiveItem("");
    setIsProfileMenuOpen(false);
  };

  const handleResetPassword = () => {
    triggerResetPasswordEmail(user?.email ?? "");
  };

  const handleLogout = () => {
    if (logoutMutation.isPending) return;
    if (token) {
      logoutMutation.mutate();
      return;
    }
    dispatch(clearAuth());
    navigate("/auth/login");
  };

  // Handle click outside to close profile menu
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        profileMenuRef.current &&
        !profileMenuRef.current.contains(event.target as Node)
      ) {
        setIsProfileMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const renderNavItems = (items: NavItem[]) => (
    <>
      {items.map((item) => (
        <div key={item.name}>
          {item.children ? (
            <>
              <button
                onClick={() => handleItemClick(item.name)}
                className="flex items-center justify-between w-full p-3 rounded-lg text-sm text-gray-700 dark:text-white
                 hover:bg-brand-500/10 dark:hover:bg-brand-400/20 transition-all duration-300"
              >
                <div className="flex items-center">
                  <item.icon className={`w-5 h-5 mr-3 shrink-0`} />
                  <span>{item.name}</span> 
                </div>
                {activeItem === item.name ? (
                  <ChevronUp className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                )}
              </button>
              {activeItem === item.name && (
                <div className="ml-2 my-1 flex flex-col gap-1 border-l-2 border-brand-500/20 dark:border-brand-400/20 pl-3">
                  {item.children.map((child) => (
                    <NavLink
                      key={child.name}
                      to={child.path}
                      onClick={handleNavLinkClick}
                      className={({ isActive }) =>
                        `flex items-center w-full p-2.5 rounded-lg text-sm transition-all duration-300 ${
                          isActive
                            ? "!bg-brand-600 dark:!bg-brand-600 !text-white dark:!text-white font-semibold shadow-lg"
                            : "text-gray-700 dark:text-white hover:bg-brand-500/10 dark:hover:bg-brand-400/20"
                        }`
                      }
                    >
                      <child.icon className={`w-4 h-4 mr-2.5 shrink-0`} />
                      <span className="truncate">{child.name}</span>
                    </NavLink>
                  ))}
                </div>
              )}
            </>
          ) : (
            <NavLink
              to={item.path}
              onClick={handleNavLinkClick}
              className={({ isActive }) =>
                `flex items-center w-full p-3 rounded-lg text-sm transition-all duration-300 ${
                  isActive
                    ? "!bg-brand-600 dark:!bg-brand-600 !text-white dark:!text-white font-semibold shadow-lg"
                    : "text-gray-700 dark:text-white hover:bg-brand-500/10 dark:hover:bg-brand-400/20"
                }`
              }
            >
              <item.icon className={`w-5 h-5 mr-3 shrink-0`} />
              <span className="truncate">{item.name}</span>
            </NavLink>
          )}
        </div>
      ))}
    </>
  );

  return (
    <nav
      className={`glass-morphism-navbar before:content-none after:content-none text-neutral-800 dark:text-neutral-100 fixed top-0 left-0 right-0 z-50 text-sm border-b border-brand-500/20 dark:border-brand-400/20 overflow-visible ${
        className || ""
      }`}
    >
      {resetPasswordDialog}
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-3">
            <Logo className="h-8 w-auto" alt="Logo" />
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={toggleMenu}
              className="text-gray-700 dark:text-neutral-100 hover:bg-brand-500/10 dark:hover:bg-brand-400/20 transition-all duration-300 p-2 rounded-lg"
              aria-label={isMenuOpen ? "Close menu" : "Open menu"}
            >
              {isMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="relative group overflow-visible" ref={profileMenuRef}>
              <button
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-brand-500/10 dark:hover:bg-brand-400/20 transition-all duration-300"
              >
                <img
                  src={`https://api.dicebear.com/9.x/initials/svg?seed=${user?.displayName || user?.fullName || "User"}`}
                  alt="User Avatar"
                  className="w-8 h-8 rounded-full border-2 border-brand-500/30 dark:border-brand-400/30"
                />
              </button>
              <div
                className={`absolute right-0 top-full mt-2 w-56 shadow-xl rounded-xl py-2 z-[100] transition-all duration-200 border border-neutral-200 dark:border-neutral-600 bg-white/90 dark:bg-neutral-800/90 backdrop-blur-md ${
                  isProfileMenuOpen
                    ? "opacity-100 visible translate-y-0"
                    : "opacity-0 invisible -translate-y-2"
                }`}
              >
                <div className="px-3 py-2 border-b border-neutral-200 dark:border-neutral-600">
                  <div className="font-medium text-sm text-neutral-900 dark:text-neutral-100 truncate">
                    {user?.displayName || user?.fullName || user?.firstName || "User"}
                  </div>
                  <div className="text-xs text-brand-600 dark:text-brand-400 truncate mt-0.5">
                    {user?.email || ""}
                  </div>
                </div>
                <NavLink
                  to="/profile"
                  onClick={handleNavLinkClick}
                  className="flex items-center w-full p-3 text-gray-700 dark:text-neutral-100 hover:bg-brand-500/10 dark:hover:bg-brand-400/20 transition-all duration-300 rounded-lg mx-2"
                >
                  <User className="w-5 h-5 mr-3 shrink-0" />
                  <span>Profile</span>
                </NavLink>
                <button
                  type="button"
                  onClick={handleResetPassword}
                  disabled={isSendingResetPasswordEmail}
                  className="flex items-center w-full p-3 text-gray-700 dark:text-neutral-100 hover:bg-brand-500/10 dark:hover:bg-brand-400/20 transition-all duration-300 rounded-lg mx-2"
                >
                  <KeyRound className="w-5 h-5 mr-3 shrink-0" />
                  <span>{isSendingResetPasswordEmail ? "Sending..." : "Reset Password"}</span>
                </button>
                <div className="flex items-center w-full p-3 text-gray-700 dark:text-neutral-100 rounded-lg mx-2">
                  <Palette className="w-5 h-5 mr-3 shrink-0" />
                  <ThemeToggle />
                </div>
                <button
                  onClick={handleLogout}
                  className="flex items-center w-full p-3 text-red-500 dark:text-red-400 hover:bg-red-500/20 dark:hover:bg-red-400/30 transition-all duration-300 rounded-lg mx-2"
                >
                  <LogOut className="w-5 h-5 mr-3 shrink-0" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
      {isMenuOpen && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setIsMenuOpen(false)}
          />
          {/* Sidebar from left */}
          <div className={`fixed left-0 top-0 h-full w-64 bg-white/95 dark:bg-neutral-800/95 backdrop-blur-md z-50 md:hidden transform transition-transform duration-300 ease-in-out shadow-2xl ${
            isMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}>
            <div className="flex flex-col h-full">
              {/* Header */}
              <div className="flex items-center ml-[20px] justify-between p-4 border-b border-brand-500/20 dark:border-brand-400/20">
                <Logo className="h-8 w-auto" alt="Logo" />
              
              </div>
              
              {/* Navigation Items */}
              <div className="flex-1 overflow-y-auto p-4 space-y-1">
                {renderNavItems(topNavItems)}
                {/* <div className="border-t border-brand-500/20 dark:border-brand-400/20 my-2" /> */}
                {renderNavItems(bottomNavItems)}
              </div>
              
              {/* Logout Button */}
              <div className="p-4 border-t border-brand-500/20 dark:border-brand-400/20">
                <button
                  onClick={handleLogout}
                  className="flex items-center w-full p-3 text-red-500 dark:text-red-400 hover:bg-red-500/20 dark:hover:bg-red-400/30 transition-all duration-300 rounded-lg"
                >
                  <LogOut className="w-5 h-5 mr-3 shrink-0" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </nav>
  );
};

export default TopNavbar;
