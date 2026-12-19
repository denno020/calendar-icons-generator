import { useMemo } from 'react';

export const useIIFE = <T>(callback: () => T, deps: any[] = []): T => {
    return useMemo(callback, deps);
};
