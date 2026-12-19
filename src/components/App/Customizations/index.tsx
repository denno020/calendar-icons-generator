import React from 'react';
import { Background } from './Background';
import { DateCustomization } from './Date';
import { HeaderCustomization } from './Header'; // Renamed export in Header.tsx
import { HeaderLabel } from './HeaderLabel';
import { Locale } from './Locale';
import { ManageFonts } from './ManageFonts';
import { Outline } from './Outline';

export const Customizations = () => {
    return (
        <div className="py-2 space-y-4">
            <div className="flex gap-2">
                <div className="w-1/2">
                    <ManageFonts />
                </div>
                <div className="w-1/2">
                    <Locale />
                </div>
            </div>
            <Background />
            <DateCustomization />
            <HeaderCustomization />
            <HeaderLabel />
            <Outline />
        </div>
    );
};
