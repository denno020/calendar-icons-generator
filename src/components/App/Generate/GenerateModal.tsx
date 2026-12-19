import React, { useState, useEffect } from 'react';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import { useAppStore } from '../../../store/useAppStore';
import { DesignPreviews } from '../DesignPreviews';
import { DisplayCalendarYear } from '../DisplayCalendarYear';
import CanvasPainter from '../../../utilities/CanvasPainter';
import { createZip } from '../../../utilities/create-zip';
import FileSaver from 'file-saver';
import Analytics from '../../../utilities/Analytics';

interface GenerateModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export const GenerateModal: React.FC<GenerateModalProps> = ({ isOpen, onClose }) => {
    const [isGenerating, setIsGenerating] = useState(false);
    const {
        designStyle,
        includeEmptyDays,
        setIncludeEmptyDays,
        headerLabelType,
        displayCalendarYear,
        // ... all other options needed for generation
        // Efficient way: just use getState inside generate function? 
        // But we need to subscribe to react to updates?
        // CanvasPainter.GenerateIcons needs options. 
        // We can access store.getState() if we import store, but useAppStore is a hook.
        // We need to pass all options. 
    } = useAppStore();

    // Access full state for generation
    const fullState = useAppStore.getState();

    const handleGenerate = async () => {
        setIsGenerating(true);

        // Use timeout to allow UI to update (spinner etc)
        setTimeout(async () => {
            try {
                // Get fresh state
                const options = useAppStore.getState();
                // We need to map store options to CanvasPainterOptions
                // CanvasPainterOptions interface in CanvasPainter.ts

                // @ts-ignore - store has all keys matching CanvasPainterOptions mostly
                const icons = CanvasPainter.GenerateIcons({
                    ...options,
                    size: 280, // Export size
                    // ensure all needed props
                });

                const zipBlob = await createZip(icons, options);
                FileSaver.saveAs(zipBlob, `${options.displayCalendarYear}.zip`);

                Analytics.IconsGenerated(options);

                onClose();
            } catch (err) {
                console.error("Generation failed", err);
                alert("Failed to generate icons. See console.");
            } finally {
                setIsGenerating(false);
            }
        }, 100);
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Generate Icons"
            size="xl"
            footer={
                <Button
                    onClick={handleGenerate}
                    disabled={isGenerating}
                    variant="primary"
                    className="w-full"
                >
                    {isGenerating ? 'Generating...' : 'Download Zip'}
                </Button>
            }
        >
            <div className="space-y-6">
                {designStyle === 'dates' && (
                    <div className="flex flex-col items-center gap-2">
                        <label className="font-medium text-gray-700">Which Year?</label>
                        <DisplayCalendarYear />
                    </div>
                )}

                <div className="bg-gray-800 text-white rounded-lg p-4">
                    <h4 className="font-medium mb-4 text-center">Preview</h4>
                    <DesignPreviews />
                    {designStyle === 'dates' && (
                        <p className="text-xs text-gray-400 text-center mt-2 italic">
                            Showing preview for current month only. Full year will be generated.
                        </p>
                    )}
                </div>

                <div className="flex items-center gap-3 justify-center">
                    <input
                        type="checkbox"
                        id="include-empty"
                        checked={includeEmptyDays}
                        onChange={(e) => setIncludeEmptyDays(e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-teal-600 focus:ring-teal-500"
                    />
                    <label htmlFor="include-empty" className="text-gray-700">
                        Include empty {designStyle === 'dates' && headerLabelType === 'days' ? 'days' : 'month'} icons?
                    </label>
                </div>
            </div>
        </Modal>
    );
};
