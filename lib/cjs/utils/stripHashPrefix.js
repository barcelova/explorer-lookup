"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stripHashPrefix = stripHashPrefix;
const string_js_1 = require("./string.js");
function stripHashPrefix(remoteHash, prefixes) {
    for (let i = 0; i < prefixes.length; i++) {
        const prefix = prefixes[i];
        if ((0, string_js_1.startsWith)(remoteHash, prefix)) {
            return remoteHash.slice(prefix.length);
        }
    }
    return remoteHash;
}
