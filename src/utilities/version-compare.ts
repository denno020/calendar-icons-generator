/**
 * Compare two application version numbers to see which is higher.
 * This function doesn't factor in patch version updates, only major/minor updates.
 * That means, version like 1.1.3 and 1.2.4 will just be compared as `1.1` and `1.2`
 */
export const versionCompare = (ver1: string, ver2: string): number => {
    if (!ver1 || !ver2) return 0;
    // Legacy implementation: strip last 2 chars and parse float.
    // "1.2.1" -> "1.2"
    const version1 = parseFloat(ver1.substring(0, ver1.length - 2));
    const version2 = parseFloat(ver2.substring(0, ver2.length - 2));

    if (version1 < version2) {
        return -1;
    }

    if (version1 > version2) {
        return 1;
    }

    return 0;
};
