"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prependHashPrefix = prependHashPrefix;
const string_js_1 = require("./string.js");
function prependHashPrefix(remoteHash, prefixes) {
    for (let i = 0; i < prefixes.length; i++) {
        const prefix = prefixes[i];
        if (!(0, string_js_1.startsWith)(remoteHash, prefix)) {
            return `${prefix}${remoteHash}`;
        }
    }
    return remoteHash;
}
