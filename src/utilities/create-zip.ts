import JSZip from 'jszip';
import { format } from 'date-fns';

interface Icon {
    canvas: HTMLCanvasElement;
    date: string;
    isBlankDate?: boolean;
}

function getFolderName(props: { isBlankDate?: boolean; options: any; date: Date }) {
    const { isBlankDate, options, date } = props;
    const { designStyle } = options;

    if (isBlankDate) {
        return 'Blanks';
    }

    if (designStyle === 'months') {
        return false;
    }

    return `${format(date, 'MM')} ${format(date, 'MMMM')}`; // e.g. "01 January"
}

function getFileName(props: { isBlankDate?: boolean; date: Date; options: any }) {
    const { isBlankDate, date, options } = props;
    const monthName = `${format(date, 'MM')} ${format(date, 'MMMM')}.png`; // e.g. "02 February.png"

    if (isBlankDate) {
        if (
            options.designStyle === 'months' ||
            options.headerLabelType === 'months'
        ) {
            return monthName; // "02 February.png"
        } else {
            return `${format(date, 'EEEE')}.png`; // e.g. "Sunday.png"
        }
    }

    if (options.designStyle === 'months') {
        return monthName;
    }

    return `${format(date, 'yyyy-MM-dd')}.png`; // e.g. "2020-02-22.png"
}

export const createZip = (icons: Icon[], options: any) => {
    const zip = new JSZip();
    icons.forEach(props => {
        const { canvas, date: dateString } = props;
        const imageData = canvas.toDataURL('image/png');
        const date = new Date(dateString);
        const folderName = getFolderName({ ...props, date, options });
        const fileName = getFileName({ ...props, date, options });

        if (folderName) {
            zip.folder(folderName as string)?.file(fileName, imageData.split('base64,')[1], {
                base64: true
            });
        } else {
            zip.file(fileName, imageData.split('base64,')[1], {
                base64: true
            });
        }
    });

    return zip.generateAsync({ type: 'blob' });
};
