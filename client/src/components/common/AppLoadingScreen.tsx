import React, { useMemo } from "react";
import Logo from "./Logo";

interface AppLoadingScreenProps {
  error?: string | null;
}

const AppLoadingScreen: React.FC<AppLoadingScreenProps> = ({ error }) => {
  // Generate particle positions once to prevent re-renders
  const particles = useMemo(() => {
    // Using a seeded random approach for consistent results
    const createSeededRandom = (initialSeed: number) => {
      let currentSeed = initialSeed;
      return () => {
        currentSeed = (currentSeed * 9301 + 49297) % 233280;
        return currentSeed / 233280;
      };
    };
    
    const seededRandom = createSeededRandom(12345);
    
    return Array.from({ length: 30 }, (_, i) => ({
      id: i,
      left: seededRandom() * 100,
      top: seededRandom() * 100,
      duration: 4 + seededRandom() * 6,
      delay: seededRandom() * 3,
      size: 2 + seededRandom() * 3,
    }));
  }, []);

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center min-h-screen w-full overflow-hidden bg-coolGrey-50">
      {/* Animated background with multiple layers */}
      <div className="absolute inset-0 overflow-hidden">
        {/* Large floating orbs */}
        <div
          className="absolute top-0 left-0 w-[600px] h-[600px] rounded-full blur-3xl animate-float-orb"
          style={{
            animationDuration: "20s",
            background:
              "radial-gradient(circle at 30% 30%, rgba(233,113,36,0.22), transparent 60%)",
          }}
        />
        <div
          className="absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full blur-3xl animate-float-orb"
          style={{
            animationDuration: "25s",
            animationDelay: "2s",
            background:
              "radial-gradient(circle at 60% 40%, rgba(233,113,36,0.18), transparent 60%)",
          }}
        />
        <div
          className="absolute top-1/2 right-1/4 w-[400px] h-[400px] rounded-full blur-3xl animate-float-orb"
          style={{
            animationDuration: "30s",
            animationDelay: "4s",
            background:
              "radial-gradient(circle at 40% 60%, rgba(23,74,191,0.16), transparent 60%)",
          }}
        />
        <div
          className="absolute bottom-1/3 left-1/4 w-[450px] h-[450px] rounded-full blur-3xl animate-float-orb"
          style={{
            animationDuration: "22s",
            animationDelay: "1s",
            background:
              "radial-gradient(circle at 50% 50%, rgba(87,137,255,0.12), transparent 60%)",
          }}
        />
        
        {/* Animated grid pattern overlay - more visible in light mode */}
        <div 
          className="absolute inset-0 opacity-[0.08] dark:opacity-[0.06] animate-grid-move"
          style={{
            backgroundImage: `
              linear-gradient(rgba(233, 113, 36, 0.15) 1px, transparent 1px),
              linear-gradient(90deg, rgba(233, 113, 36, 0.15) 1px, transparent 1px)
            `,
            backgroundSize: "60px 60px",
            backgroundPosition: "0 0"
          }}
        />
        
        {/* Radial gradient overlay for depth */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 60%, transparent 0%, transparent 60%, rgba(15,14,13,0.08) 100%)",
          }}
        />
      </div>

      {/* Main content container - full screen centered */}
      <div className="relative z-10 flex flex-col items-center justify-center min-h-screen w-full px-4 sm:px-6 py-8">
        {/* Glass morphism card - larger and more prominent */}
        <div className="card rounded-3xl p-10 sm:p-14 md:p-18 border shadow-card-lg relative overflow-hidden w-full max-w-lg flex flex-col items-center backdrop-blur-xl bg-white">
          {/* Animated shimmer effect */}
          <div
            className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/40 to-transparent"
            style={{ animationDuration: "4s" }}
          />
          
          {/* Animated border glow - more visible in light mode */}
          <div
            className="absolute inset-0 rounded-3xl border-2 animate-border-pulse"
            style={{ borderColor: "rgba(233,113,36,0.25)" }}
          />
          
          {/* Logo container with enhanced glow */}
          <div className="relative mb-10 sm:mb-12 flex items-center justify-center w-full animate-logo-float">
            {/* Multiple glow layers - enhanced for light mode */}
            <div
              className="absolute -inset-8 rounded-full blur-3xl animate-pulse-glow"
              style={{ animationDuration: "3s", background: "rgba(233,113,36,0.18)" }}
            />
            <div
              className="absolute -inset-4 rounded-full blur-2xl animate-pulse-glow"
              style={{ animationDuration: "2.5s", animationDelay: "0.5s", background: "rgba(233,113,36,0.12)" }}
            />
            <div className="relative flex items-center justify-center z-10">
              <Logo
                alt="Intellisolar"
                className="w-32 h-auto sm:w-40 md:w-48 object-contain drop-shadow-2xl"
              />
            </div>
          </div>

          {/* Advanced loading spinner - only show when not error */}
          {!error && (
            <div className="relative flex items-center justify-center mb-8 sm:mb-10 w-full" style={{ minHeight: "144px" }}>
              {/* Outer static ring */}
              <div className="absolute w-28 h-28 sm:w-32 sm:h-32 md:w-36 md:h-36 border-4 border-neutral-200 dark:border-neutral-700 rounded-full" />
              
              {/* Rotating ring with gradient */}
              <div className="absolute w-28 h-28 sm:w-32 sm:h-32 md:w-36 md:h-36 border-4 border-transparent rounded-full animate-spin-slow" style={{ 
                borderTopColor: "rgb(233, 113, 36)",
                borderRightColor: "rgba(233, 113, 36, 0.6)",
                borderBottomColor: "rgba(233, 113, 36, 0.2)",
                animationDuration: "2s"
              }} />
              
              {/* Counter-rotating inner ring */}
              <div
                className="absolute w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 border-3 border-transparent rounded-full animate-spin-reverse"
                style={{ animationDuration: "1.5s", borderBottomColor: "rgb(233, 113, 36)" }}
              />
              
              {/* Pulsing inner circle */}
              <div
                className="absolute w-16 h-16 sm:w-20 sm:h-20 md:w-24 md:h-24 rounded-full animate-pulse-scale"
                style={{
                  animationDuration: "2s",
                  background:
                    "radial-gradient(circle at 30% 30%, rgba(233,113,36,0.22), rgba(233,113,36,0.10))",
                }}
              />
              
              {/* Center dot with glow */}
              <div
                className="absolute w-3 h-3 sm:w-4 sm:h-4 md:w-5 md:h-5 rounded-full animate-pulse"
                style={{
                  animationDuration: "1s",
                  background: "rgb(233,113,36)",
                  boxShadow: "0 0 22px rgba(233,113,36,0.55)",
                }}
              />
            </div>
          )}
          
          {/* Error icon - show when error */}
          {error && (
            <div className="relative flex items-center justify-center mb-8 sm:mb-10 w-full" style={{ minHeight: "144px" }}>
              <div className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-full bg-red-100 dark:bg-red-50 flex items-center justify-center">
                <svg className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
            </div>
          )}

          {/* Loading text with vibrant colors or error message */}
          <div className="text-center mb-6 sm:mb-8 w-full">
            {error ? (
              <>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-red-600 dark:text-red-400 mb-3" style={{ 
                  textShadow: "0 2px 8px rgba(239, 68, 68, 0.2)",
                }}>
                  Unable to Load Application
                </h2>
                <div className="space-y-3">
                  <p className="text-base sm:text-lg md:text-xl text-red-500 dark:text-red-400 font-semibold">
                    {import.meta.env.DEV 
                      ? error 
                      : "An error occurred while loading your profile. Please try refreshing the page or contact support if the issue persists."}
                  </p>
                  {import.meta.env.DEV && error && (
                    <div className="mt-4 p-4 bg-red-50 dark:bg-red-50 rounded-lg border border-red-200 dark:border-red-800">
                      <p className="text-sm text-red-700 dark:text-red-300 font-mono break-words">
                        {error}
                      </p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-brand-700 dark:text-brand-400 mb-3 animate-text-shimmer" style={{ 
                  textShadow: "0 2px 8px rgba(233, 113, 36, 0.2)",
                  animationDuration: "3s"
                }}>
                  Loading Intellisolar
                </h2>
                <p className="text-base sm:text-lg md:text-xl text-brand-600 dark:text-neutral-dark-700 font-semibold animate-fade-in-up" style={{ animationDelay: "0.3s" }}>
                  Initializing your dashboard...
                </p>
              </>
            )}
          </div>

          {/* Enhanced progress dots with wave animation - only show when not error */}
          {!error && (
            <div className="flex items-center justify-center gap-3 w-full">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className="w-3 h-3 sm:w-3.5 sm:h-3.5 rounded-full bg-brand-600 animate-bounce-dot"
                  style={{
                    animationDuration: "1.4s",
                    animationDelay: `${index * 0.15}s`,
                    animationIterationCount: "infinite"
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Enhanced floating particles - more visible in light mode */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {particles.map((particle) => (
            <div
              key={particle.id}
              className="absolute rounded-full bg-brand-600 animate-float-particle"
              style={{
                left: `${particle.left}%`,
                top: `${particle.top}%`,
                width: `${particle.size}px`,
                height: `${particle.size}px`,
                animationDuration: `${particle.duration}s`,
                animationDelay: `${particle.delay}s`,
                animationIterationCount: "infinite",
                opacity: 0.45,
                boxShadow: `0 0 ${particle.size * 2}px rgba(233, 113, 36, 0.4)`
              }}
            />
          ))}
        </div>
      </div>

      {/* Enhanced CSS animations */}
      <style>{`
        @keyframes shimmer {
          0% {
            transform: translateX(-100%);
          }
          100% {
            transform: translateX(100%);
          }
        }
        
        @keyframes float-orb {
          0%, 100% {
            transform: translate(0, 0) scale(1);
          }
          25% {
            transform: translate(30px, -30px) scale(1.1);
          }
          50% {
            transform: translate(-20px, 20px) scale(0.9);
          }
          75% {
            transform: translate(20px, 30px) scale(1.05);
          }
        }
        
        @keyframes grid-move {
          0% {
            background-position: 0 0;
          }
          100% {
            background-position: 60px 60px;
          }
        }
        
        @keyframes border-pulse {
          0%, 100% {
            opacity: 0.3;
          }
          50% {
            opacity: 0.6;
          }
        }
        
        @keyframes pulse-glow {
          0%, 100% {
            opacity: 0.4;
            transform: scale(1);
          }
          50% {
            opacity: 0.7;
            transform: scale(1.1);
          }
        }
        
        @keyframes logo-float {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-8px);
          }
        }
        
        @keyframes spin-slow {
          from {
            transform: rotate(0deg);
          }
          to {
            transform: rotate(360deg);
          }
        }
        
        @keyframes spin-reverse {
          from {
            transform: rotate(360deg);
          }
          to {
            transform: rotate(0deg);
          }
        }
        
        @keyframes pulse-scale {
          0%, 100% {
            transform: scale(1);
            opacity: 0.6;
          }
          50% {
            transform: scale(1.1);
            opacity: 0.9;
          }
        }
        
        @keyframes text-shimmer {
          0% {
            background-position: -200% 0;
          }
          100% {
            background-position: 200% 0;
          }
        }
        
        @keyframes fade-in-up {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        @keyframes bounce-dot {
          0%, 100% {
            transform: translateY(0) scale(1);
            opacity: 0.7;
          }
          50% {
            transform: translateY(-12px) scale(1.2);
            opacity: 1;
          }
        }
        
        @keyframes float-particle {
          0% {
            transform: translateY(0) translateX(0) scale(1);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          90% {
            opacity: 1;
          }
          100% {
            transform: translateY(-100vh) translateX(30px) scale(0.5);
            opacity: 0;
          }
        }
        
        .animate-shimmer {
          animation: shimmer 4s ease-in-out infinite;
        }
        
        .animate-float-orb {
          animation: float-orb ease-in-out infinite;
        }
        
        .animate-grid-move {
          animation: grid-move 20s linear infinite;
        }
        
        .animate-border-pulse {
          animation: border-pulse 3s ease-in-out infinite;
        }
        
        .animate-pulse-glow {
          animation: pulse-glow 3s ease-in-out infinite;
        }
        
        .animate-logo-float {
          animation: logo-float 4s ease-in-out infinite;
        }
        
        .animate-spin-slow {
          animation: spin-slow linear infinite;
        }
        
        .animate-spin-reverse {
          animation: spin-reverse linear infinite;
        }
        
        .animate-pulse-scale {
          animation: pulse-scale 2s ease-in-out infinite;
        }
        
        .animate-text-shimmer {
          animation: text-shimmer 3s linear infinite;
        }
        
        .animate-fade-in-up {
          animation: fade-in-up 0.8s ease-out forwards;
          opacity: 0;
        }
        
        .animate-bounce-dot {
          animation: bounce-dot ease-in-out infinite;
        }
        
        .animate-float-particle {
          animation: float-particle linear infinite;
        }
      `}</style>
    </div>
  );
};

export default AppLoadingScreen;
