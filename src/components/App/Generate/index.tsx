import React, { useState } from 'react';
import { Button } from '../../ui/Button';
import { GenerateModal } from './GenerateModal';

export const Generate = () => {
    const [isModalOpen, setIsModalOpen] = useState(false);

    return (
        <>
            <Button
                variant="primary"
                size="lg"
                className="w-full font-semibold shadow-lg hover:shadow-xl transition-all"
                onClick={() => setIsModalOpen(true)}
            >
                Generate Icons
            </Button>

            <GenerateModal
                isOpen={isModalOpen}
                onClose={() => setIsModalOpen(false)}
            />
        </>
    );
};
