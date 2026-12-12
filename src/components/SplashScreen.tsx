import React from 'react';
import { TOGIC_LOGO_URL } from '../types';

export const SplashScreen: React.FC<{ companyName: string; motto: string; logoUrl?: string }> = ({
  companyName,
  motto,
  logoUrl,
}) => {
  return (
    <div className="fixed inset-0 z-50 bg-[#080514] text-white flex flex-col items-center justify-center px-6">
      <div className="flex flex-col items-center text-center max-w-sm">
        <div className="w-32 h-32 mb-6 flex items-center justify-center">
          <img
            src={logoUrl || TOGIC_LOGO_URL}
            alt="TOGIC TECHNOLOGIES Logo"
            className="w-full h-full object-contain"
            referrerPolicy="no-referrer"
          />
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
          {companyName}
        </h1>
        <p className="mt-2 text-xs sm:text-sm font-medium tracking-wider text-cyan-300">
          {motto}
        </p>
        <div className="mt-8 w-40 h-1 bg-white/10 rounded-full overflow-hidden">
          <div className="h-full w-1/2 bg-gradient-to-r from-[#7C2AE8] to-[#00A8E8] animate-[pulse_1s_ease-in-out_infinite] rounded-full" />
        </div>
      </div>
    </div>
  );
};
