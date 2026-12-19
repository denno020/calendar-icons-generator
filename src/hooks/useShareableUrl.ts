import { useClipboard } from './clipboardHook';
import { useAppStore } from '../store/useAppStore';

export const useShareableUrl = () => {
    const { copyTextToClipboard } = useClipboard();
    // We need to access almost all state.
    // Instead of destructuring everything, we can use getState in the update function?
    // But legacy hook destructured it.
    // Let's use getState to avoid re-renders of this hook if not needed, 
    // though the hook is likely called in components that don't render often or are leaves.
    // Actually, Share button uses it.

    // We need `addSuccess` from alerts slice.
    const addSuccess = useAppStore(state => state.addSuccess);

    const update = async () => {
        try {
            const state = useAppStore.getState();
            const obj = {
                isHeaderActive: state.isHeaderActive,
                headerColor: state.headerColor,
                headerHeightFactor: state.headerHeightFactor,
                headerHeightPercentage: state.headerHeightPercentage,
                dateColor: state.dateColor,
                dateFormat: state.dateFormat,
                dateFont: state.dateFont,
                backgroundColor: state.backgroundColor,
                headerLabelFormat: state.headerLabelFormat,
                headerLabelFont: state.headerLabelFont,
                headerLabelType: state.headerLabelType,
                isHeaderLabelActive: state.isHeaderLabelActive,
                headerLabelColor: state.headerLabelColor,
                isOutlineActive: state.isOutlineActive,
                outlineColor: state.outlineColor,
                headerLabelFontSizeFactor: state.headerLabelFontSizeFactor,
                dateFontSizeFactor: state.dateFontSizeFactor,
                dateFontSizePercentage: state.dateFontSizePercentage,
                headerLabelFontSizePercentage: state.headerLabelFontSizePercentage,
                borderRadius: state.borderRadius,
                outlineWidth: state.outlineWidth,
                designStyle: state.designStyle
            };

            // Convert object to query string
            const params = new URLSearchParams();
            Object.entries(obj).forEach(([key, value]) => {
                // TS might complain about value types. Coerce to string.
                params.append(key, String(value));
            });

            const queryString = params.toString();
            const newUrl = `${window.location.protocol}//${window.location.host}${window.location.pathname}?${queryString}`;

            // Update URL without reload
            window.history.pushState({ path: newUrl }, '', newUrl);

            await copyTextToClipboard(newUrl);
            addSuccess('URL has been copied to clipboard!');
        } catch (error) {
            console.error("Failed to share URL", error);
        }
    };

    return {
        update
    };
};
