import { startsWith } from './string.js';
export function stripHashPrefix(remoteHash, prefixes) {
    for (let i = 0; i < prefixes.length; i++) {
        const prefix = prefixes[i];
        if (startsWith(remoteHash, prefix)) {
            return remoteHash.slice(prefix.length);
        }
    }
    return remoteHash;
}
