import React from 'react';
import { DesignToggle } from '../DesignToggle';

export const Header = () => {
    return (
        <header className="flex items-center justify-between px-4 py-3 bg-white border-b border-gray-200">
            <h1 className="text-xl font-bold text-gray-800">Calendar Icons Generator</h1>
            <div>
                <DesignToggle />
            </div>
        </header>
    );
};
