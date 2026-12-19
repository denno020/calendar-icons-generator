import React, { useState, useRef, useEffect } from 'react';
import { HexColorPicker } from 'react-colorful';
import { useClickOutside } from '../../hooks/useClickOutside'; // Need to implement this or use a simple ref check

// Simple click outside hook implementation if not exists
function useClickOutsideHook(ref: React.RefObject<HTMLElement>, handler: () => void) {
    useEffect(() => {
        const listener = (event: MouseEvent | TouchEvent) => {
            if (!ref.current || ref.current.contains(event.target as Node)) {
                return;
            }
            handler();
        };
        document.addEventListener('mousedown', listener);
        document.addEventListener('touchstart', listener);
        return () => {
            document.removeEventListener('mousedown', listener);
            document.removeEventListener('touchstart', listener);
        };
    }, [ref, handler]);
}

interface ColourPickerProps {
    value: string;
    onChange: (color: string) => void;
}

export const ColourPicker: React.FC<ColourPickerProps> = ({ value, onChange }) => {
    const [isOpen, setIsOpen] = useState(false);
    const popover = useRef<HTMLDivElement>(null);

    useClickOutsideHook(popover, () => setIsOpen(false));

    return (
        <div className="relative">
            <div
                className="w-8 h-8 rounded-full border border-gray-300 cursor-pointer shadow-sm"
                style={{ backgroundColor: value }}
                onClick={() => setIsOpen(!isOpen)}
            />

            {isOpen && (
                <div className="absolute top-10 left-0 z-50 animate-in fade-in zoom-in-95 duration-200" ref={popover}>
                    <HexColorPicker color={value} onChange={onChange} />
                </div>
            )}
        </div>
    );
};
