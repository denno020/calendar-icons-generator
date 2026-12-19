export const useClipboard = () => {
    function fallbackCopyTextToClipboard(text: string): Promise<void> {
        const textArea = document.createElement('textarea');
        textArea.value = text;

        // Avoid scrolling to bottom
        textArea.style.top = '0';
        textArea.style.left = '0';
        textArea.style.position = 'fixed';

        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        return new Promise((res, rej) => {
            try {
                const successful = document.execCommand('copy');
                const msg = successful ? 'successful' : 'unsuccessful';
                console.log('Fallback: Copying text command was ' + msg);
                if (successful) res(); else rej();
            } catch (err) {
                console.error('Fallback: Oops, unable to copy', err);
                rej(err);
            }
            document.body.removeChild(textArea);
        });
    }

    function copyTextToClipboard(text: string): Promise<void> {
        if (!navigator.clipboard) {
            return fallbackCopyTextToClipboard(text);
        }

        return navigator.clipboard.writeText(text);
    }

    return {
        copyTextToClipboard
    };
};
