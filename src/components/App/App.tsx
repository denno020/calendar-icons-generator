import React, { useState } from 'react';
import { Alerts } from './Alerts';
import { Header } from './Header';
import { Design } from './Design';
import { Share } from './Share';
import StartDarkModeToggle from './DarkModeToggle'; // Default export
import { Sidebar } from './Sidebar'; // Ensure CheckboxPill export
import { Generate } from './Generate';
import { Footer } from './Footer';
import { useAppStore } from '../../store/useAppStore';

// Assuming SuccessModal logic is inside Generate/GenerateModal or we need it separately?
// Legacy App had SuccessModal separate. 
// My Generate logic shows modal. 
// But after generation success, does it show another modal?
// Legacy: Generate onComplete={() => setIsSuccessShowing(true)}.
// My GenerateModal handles the generation and closing.
// If I want to show success message or modal, I can do it in GenerateModal or add it here.
// Let's stick to simple "Success" alert or similar for now, or just use GenerateModal's feedback.
// Legacy SuccessModal had "Share" and "Donation".
// My GenerateModal closes.
// Maybe I should add a SuccessModal if user wants it? 
// For now, I'll rely on Alerts for success message.

export const App = () => {
    const isDarkMode = useAppStore(state => state.isDarkModeEnabled);

    return (
        <main
            className={`min-h-screen flex flex-col bg-gray-50 text-gray-900 font-sans transition-colors duration-200 ${isDarkMode ? 'dark' : ''}`}
            data-theme={isDarkMode ? 'dark' : 'light'}
        >
            {/* Dark mode class on main might not be enough if I use tailwind 'dark:' classes which rely on 'dark' class on HTML or parent. 
          If configured 'class' strategy in tailwind.config, I need 'dark' class on a parent.
          If I put it on main, child components inside main will support dark mode if they use dark: modifier.
          I need to check tailwind.config.
      */}

            <Alerts />

            <Header />

            <div className="flex-grow flex flex-col md:flex-row max-w-7xl mx-auto w-full p-4 gap-6">
                {/* Main Content Area */}
                <div className="flex-grow flex flex-col gap-6">
                    <Design />

                    {/* Mobile Sidebar stuff that might be moved here? 
                  Legacy had sidebar-header with Share/DarkMode. 
                  In desktop, Sidebar is on side.
              */}
                </div>

                {/* Sidebar Area */}
                <div className="w-full md:w-80 flex-shrink-0 flex flex-col gap-4">
                    <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
                        <h3 className="font-semibold text-gray-700 mb-3">Settings</h3>
                        <Share />
                        <StartDarkModeToggle />
                    </div>

                    <Sidebar />

                    <div className="mt-4">
                        <Generate />
                    </div>
                </div>
            </div>

            <Footer />
        </main>
    );
};
