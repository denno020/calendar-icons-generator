/**
 * JavaScript code to detect available availability of a
 * particular font in a browser using JavaScript and CSS.
 */
class Detector {
    document: Document;

    constructor(doc: Document) {
        this.document = doc;
    }

    detect(font: string): boolean {
        // a font will be compared against all the three default fonts.
        // and if it doesn't match all 3 then that font is not available.
        const baseFonts = ['monospace', 'sans-serif', 'serif'];

        // we use m or w because these two characters take up the maximum width.
        // And we use a LLi so that the same matching fonts can get separated
        const testString = 'mmmmmmmmmmlli';

        // we test using 72px font size, we may use any size. I guess larger the better.
        const testSize = '72px';

        const h = this.document.getElementsByTagName('body')[0];

        // create a SPAN in the document to get the width of the text we use to test
        const s = this.document.createElement('span');
        s.style.fontSize = testSize;
        s.innerHTML = testString;
        const defaultWidth: Record<string, number> = {};
        const defaultHeight: Record<string, number> = {};

        for (const baseFont of baseFonts) {
            // get the default width for the three base fonts
            s.style.fontFamily = baseFont;
            h.appendChild(s);
            defaultWidth[baseFont] = s.offsetWidth; // width for the default font
            defaultHeight[baseFont] = s.offsetHeight; // height for the default font
            h.removeChild(s);
        }

        let detected = false;
        for (const baseFont of baseFonts) {
            s.style.fontFamily = font + ',' + baseFont; // name of the font along with the base font for fallback.
            h.appendChild(s);
            const matched =
                s.offsetWidth !== defaultWidth[baseFont] ||
                s.offsetHeight !== defaultHeight[baseFont];
            h.removeChild(s);
            detected = detected || matched;
        }
        return detected;
    }
}

export default (fontName: string, doc: Document = document): boolean => {
    const d = new Detector(doc);
    return d.detect(fontName);
};
