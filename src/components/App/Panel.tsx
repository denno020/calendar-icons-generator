import React from 'react';
import { FaPalette, FaChevronDown, FaChevronUp } from 'react-icons/fa';
import { CheckboxPill } from './CheckboxPill';
import { ColourPicker } from './ColourPicker';
import { PanelControl } from './PanelControl';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

interface PanelProps {
    id: string;
    title: string;
    toggle?: boolean;
    setToggle?: (value: boolean) => void;
    colour: string;
    setColour: (value: string) => void;
    children?: React.ReactNode;
    defaultOpen?: boolean;
}

export const Panel: React.FC<PanelProps> = ({
    id,
    title,
    toggle,
    setToggle,
    colour,
    setColour,
    children,
    defaultOpen = true,
}) => {
    const [isOpen, setIsOpen] = React.useState(defaultOpen);

    // If toggle is false, content should be hidden (or panel disabled/closed?)
    // Legacy code: if toggle is false, children are not rendered.
    // Legacy also seems to just have a header with checkbox.
    // Let's make the header clickable to collapse/expand if enabled.

    const isEnabled = toggle !== undefined ? toggle : true;

    return (
        <div className="border border-gray-200 rounded-lg bg-white shadow-sm mb-4 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 bg-gray-50 border-b border-gray-100">
                <label
                    htmlFor={`${id}-active`}
                    className="font-semibold text-gray-700 select-none cursor-pointer flex-grow"
                    onClick={() => setIsOpen(!isOpen)}
                >
                    {title}
                </label>

                <div className="flex items-center gap-3">
                    {toggle !== undefined && setToggle && (
                        <CheckboxPill
                            id={`${id}-active`}
                            checked={toggle}
                            onChange={(e) => setToggle(e.target.checked)}
                        />
                    )}
                    <button
                        onClick={() => setIsOpen(!isOpen)}
                        className="text-gray-400 hover:text-gray-600 focus:outline-none"
                    >
                        {isOpen ? <FaChevronUp size={12} /> : <FaChevronDown size={12} />}
                    </button>
                </div>

            </div>

            {isOpen && isEnabled && (
                <div className="p-4 space-y-2 animate-in slide-in-from-top-2 duration-200">
                    <PanelControl
                        label={<FaPalette size="24px" className="text-gray-400" />}
                        id={`${id}-color`}
                        title={`${title} Color`}
                    >
                        <div className="flex items-center">
                            <ColourPicker value={colour} onChange={setColour} />
                            <span className="ml-3 text-xs text-gray-500 font-mono uppercase">{colour}</span>
                        </div>
                    </PanelControl>
                    {children}
                </div>
            )}
        </div>
    );
};
