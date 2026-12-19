import React from 'react';
import { Customizations } from '../Customizations';

// Stub for ReactAdSense until we decide to install it or use something else
const AdSenseStub = () => (
    <div style={{ display: 'block', width: '380px', height: '120px', margin: '0 auto', background: '#f0f0f0', textAlign: 'center', lineHeight: '120px', color: '#999' }}>
        AdSense Placeholder
    </div>
);

export const Sidebar = () => {
    return (
        <aside className="w-full md:w-[400px] flex-shrink-0 p-4 bg-white border-r border-gray-200 overflow-y-auto h-full">
            <Customizations />
            <div className="mt-8">
                <AdSenseStub />
            </div>
        </aside>
    );
};
