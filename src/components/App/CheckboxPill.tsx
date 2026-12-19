import React from 'react';

interface CheckboxPillProps {
    id: string;
    checked: boolean;
    onChange: () => void;
    label?: string;
}

export const CheckboxPill: React.FC<CheckboxPillProps> = ({
    id,
    checked,
    onChange,
    label = ''
}) => {
    return (
        <div className="flex items-center gap-2">
            <label htmlFor={id} className="relative inline-flex items-center cursor-pointer">
                <input
                    type="checkbox"
                    id={id}
                    className="sr-only peer"
                    checked={checked}
                    onChange={onChange}
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-teal-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                {/* "Off" label in legacy was weirdly placed outside? Legacy html: input, label(Off), span(label). */}
                {/* I implemented standard toggle switch style above. User can refine if needed. */}
            </label>
            {label && <span className="text-sm font-medium text-gray-900">{label}</span>}
        </div>
    );
};
