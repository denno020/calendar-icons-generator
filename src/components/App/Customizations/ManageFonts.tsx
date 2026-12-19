import React, { useState } from 'react';
import { Button } from '../../ui/Button';
import { Modal } from '../../ui/Modal';
import { CustomFont } from './CustomFont';
import { useAppStore } from '../../../store/useAppStore';
import { FaTrash } from 'react-icons/fa';
import { useShallow } from 'zustand/react/shallow';

export const ManageFonts = () => {
    const [isOpen, setIsOpen] = useState(false);
    const { customFonts, removeCustomFont } = useAppStore(useShallow((state) => ({
        customFonts: state.customFonts,
        removeCustomFont: state.removeCustomFont
    })));

    return (
        <>
            <Button
                variant="outline"
                className="w-full"
                onClick={() => setIsOpen(true)}
            >
                Manage Fonts
            </Button>

            <Modal
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                title="Manage Fonts"
                size="lg"
                footer={
                    <Button onClick={() => setIsOpen(false)}>Done</Button>
                }
            >
                <div className="space-y-6">
                    <div>
                        <h4 className="font-medium mb-2">Add Custom Font</h4>
                        <CustomFont />
                    </div>

                    <div>
                        <h4 className="font-medium mb-2">Custom Fonts Added</h4>
                        <div className="border rounded-md divide-y">
                            {customFonts.length === 0 ? (
                                <div className="p-3 text-gray-500 text-sm">No custom fonts added</div>
                            ) : (
                                customFonts.map((font) => (
                                    <div
                                        key={font}
                                        className="flex items-center justify-between p-3 hover:bg-gray-50"
                                    >
                                        <span className="font-medium">{font}</span>
                                        <button
                                            onClick={() => removeCustomFont(font)}
                                            className="text-red-500 hover:text-red-700 p-1"
                                            title="Remove this custom font"
                                        >
                                            <FaTrash />
                                        </button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </Modal>
        </>
    );
};
