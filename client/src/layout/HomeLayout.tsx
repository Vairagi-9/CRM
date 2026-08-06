import React from "react";
import { Outlet } from "react-router-dom";
import BgImage from "@/assets/Auth-Img/bg.jpg";
import BgImage2 from "@/assets/Auth-Img/crop-bg.jpg";
import Blacklogo from "@/assets/Auth-Img/logo.png";

const HomeLayout: React.FC = () => {
  return (
    <div
      className="h-screen w-full flex items-center justify-center overflow-hidden"
      style={{
        backgroundImage: `url(${BgImage})`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="flex w-full p-2 h-full md:h-[calc(100vh-56px)] md:max-h-[780px] md:w-[calc(100vw-112px)] md:max-w-[1200px] bg-white md:rounded-2xl shadow-2xl overflow-hidden">
        {/* Left Panel */}
        <div
          className="hidden md:flex md:w-[44%] flex-col justify-between p-10 bg-cover bg-center relative rounded-2xl"
          style={{ backgroundImage: `url(${BgImage2})` }}
        >
          <div className="relative w-full flex justify-center items-center z-10 mt-2">
            <img
              src={Blacklogo}
              alt="Logo"
              className="w-[22rem] h-auto opacity-90 object-contain"
            />
          </div>
          <div className="relative z-10">
            <h2 className="text-[2.6rem] font-light text-white leading-snug tracking-tight">
              <span>Digitilizing</span>
              <br />
              <span className="font-semibold text-white">Your Energy</span>
            </h2>
            <div className="md:w-[15rem] w-[10rem] h-[1px] bg-brand-500 my-5 rounded-full" />
            <p className="text-white text-base leading-relaxed">
              Crafting Rugged Solutions for a Sustainable Tomorrow
            </p>
          </div>
        </div>

        {/* Right Panel — page content */}
        <div className="flex-1 flex flex-col justify-center px-8 sm:px-14 md:px-16 lg:px-20 bg-white overflow-y-auto">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default HomeLayout;
