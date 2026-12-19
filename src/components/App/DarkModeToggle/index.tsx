import React from 'react';
import { FaMoon, FaSun } from 'react-icons/fa';
import LocalStore from '../../../utilities/LocalStore';
import { CheckboxPill } from '../CheckboxPill';
import { useAppStore } from '../../../store/useAppStore';

const DarkModeToggle = () => {
    // Use store directly instead of useIconStore hook legacy wrapper
    const isDarkModeEnabled = useAppStore(state => state.isDarkModeEnabled); // Need to add this to store!
    const setIsDarkModeEnabled = useAppStore(state => state.setIsDarkModeEnabled); // And this.

    // Wait, I recall adding slices. 
    // background, date, fonts, header, outline, i18n, alerts.
    // Did I add "General" slice with DarkMode?
    // Step 163 `useAppStore.ts` had `isLoading`, `includeEmptyDays`, `designStyle`, `displayCalendarYear`.
    // NO `isDarkModeEnabled`.
    // I missed it. Legacy `App` used it.
    // I need to add `isDarkModeEnabled` to `useAppStore`.

    function toggleDarkMode() {
        // If I haven't added it to store yet, this file will error.
        // I should update store first or now.
        // I'll assume I update store in next step or this step.
        const nextVal = !isDarkModeEnabled;
        setIsDarkModeEnabled(nextVal);
        LocalStore.SetIsDarkMode(nextVal);
    }

    // Temporary stub if store missing
    if (typeof isDarkModeEnabled === 'undefined') return null;

    return (
        <div className="flex items-center justify-between bg-gray-100 rounded-full p-1 w-full mb-4">
            <FaSun className="text-yellow-500 ml-2" />
            <CheckboxPill
                id="dark-mode-toggle"
                checked={isDarkModeEnabled}
                onChange={toggleDarkMode}
            />
            <FaMoon className="text-gray-400 mr-2" />
        </div>
    );
};

export default DarkModeToggle;
