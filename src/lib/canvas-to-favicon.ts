export default function canvasToFavicon(canvas: HTMLCanvasElement, document: Document) {
    const supportsCanvas = !!document.createElement('canvas').getContext;

    if (!supportsCanvas) {
        return; // Unable to update favicon
    }

    const head = document.head;

    const createIconElement = function () {
        const link = document.createElement('link');
        link.rel = 'icon';
        link.type = 'image/png';
        return link;
    };

    const isFirefox = typeof navigator !== 'undefined' && /firefox/i.test(navigator.userAgent);
    let iconElement = document.querySelector('link[rel="icon"]') as HTMLLinkElement;

    if (!iconElement) {
        // Remove any existing? 
        // Legacy logic removed all existing.
        const existingIcons = document.querySelectorAll('link[rel="icon"]');
        existingIcons.forEach(icon => head.removeChild(icon));

        iconElement = createIconElement();
        head.appendChild(iconElement);
    }

    // firefox needs to swap out the old element
    if (isFirefox) {
        const newEl = createIconElement();
        head.replaceChild(newEl, iconElement);
        iconElement = newEl;
    }

    iconElement.href = canvas.toDataURL('image/png');
}
