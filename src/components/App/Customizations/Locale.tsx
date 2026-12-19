import React, { useState, useEffect } from 'react';
import { Button } from '../../ui/Button';
import { Modal } from '../../ui/Modal';
import { Select } from '../../ui/Select';
import { useAppStore } from '../../../store/useAppStore';
import { FaLanguage } from 'react-icons/fa';
import localeCodes from './utils/locale-codes';
import { useShallow } from 'zustand/react/shallow';

export const Locale = () => {
    const [isOpen, setIsOpen] = useState(false);
    const { locale, setLocale } = useAppStore(useShallow((state) => ({
        locale: state.locale,
        setLocale: state.setLocale
    })));
    const [specifiedLocale, setSpecifiedLocale] = useState(locale);

    // Sync specifiedLocale with locale when modal opens or locale changes externally
    useEffect(() => {
        setSpecifiedLocale(locale);
    }, [locale, isOpen]);


    const handleSetPreferredLocale = () => {
        setIsOpen(false);
        setLocale(specifiedLocale);
    };

    return (
        <>
            <Button
                variant="outline"
                className="w-full flex items-center justify-center gap-2"
                onClick={() => setIsOpen(true)}
            >
                <FaLanguage size="20px" />
                Change Locale
            </Button>

            <Modal
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                title={
                    <div className="flex items-center gap-2">
                        <FaLanguage size="24px" />
                        <span>Change Locale</span>
                    </div>
                }
                footer={
                    <div className="w-full flex justify-between items-center">
                        <span className="text-xs text-gray-500 italic">
                            App might need a refresh to fully apply locale changes.
                        </span>
                        <Button onClick={handleSetPreferredLocale}>Set</Button>
                    </div>
                }
            >
                <Select
                    value={specifiedLocale}
                    onChange={(e) => setSpecifiedLocale(e.target.value)}
                >
                    {localeCodes.map((l) => (
                        <option key={l.code} value={l.code}>
                            {l.label}
                        </option>
                    ))}
                </Select>
            </Modal>
        </>
    );
};
