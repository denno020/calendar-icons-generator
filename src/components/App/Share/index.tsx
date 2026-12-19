import React from 'react';
import { Button } from '../../ui/Button';
import { useShareableUrl } from '../../../hooks/useShareableUrl';

export const Share = () => {
    const { update } = useShareableUrl();

    return (
        <div className="mb-4">
            <Button className="w-full" onClick={() => update()} variant="secondary">
                Share URL
            </Button>
        </div>
    );
};
