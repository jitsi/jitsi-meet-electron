/**
 * Port of Jitsi Meet's safeStartCase (lodash words + upperFirst) so the
 * Electron window title matches the conference name Jitsi displays in its UI.
 *
 * @param {string} roomName - The room name from the conference URL.
 * @returns {string}
 */
export function formatConferenceName(roomName: string): string {
    let decodedRoomName = roomName;

    try {
        decodedRoomName = decodeURIComponent(roomName);
    } catch {
        // Keep the raw room name if it is not valid percent-encoded text.
    }

    const words = decodedRoomName
        .replace(/['\u2019]/g, '')
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .match(/[\p{L}]+|[\p{N}]+/gu);

    return words
        ?.map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ') ?? '';
}
