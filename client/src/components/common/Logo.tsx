import React from "react";
import logoLight from "@/assets/logo.svg";
import logoDark from "@/assets/logo-dark.svg";
import { useNavigate } from "react-router-dom";

interface LogoProps {
  className?: string;
  alt?: string;
}

const Logo: React.FC<LogoProps> = ({ className = "", alt = "App Logo" }) => {
  const navigate = useNavigate()
  return (
    <>
      <img
        src={logoLight}
        alt={alt}
        className={`dark:hidden ${className} cursor-pointer`}
        loading="lazy"
        onClick={() => navigate("/dashboard")}
      />
      <img
        src={logoDark}
        alt={alt}
        className={`hidden dark:block ${className} cursor-pointer`}
        loading="lazy"
        onClick={() => navigate("/dashboard")}
      />
    </>
  );
};

export default Logo;
