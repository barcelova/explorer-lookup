"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startsWith = startsWith;
exports.capitalize = capitalize;
function startsWith(stringContent, pattern) {
    if (typeof stringContent !== 'string') {
        console.warn('Trying to test a non string variable');
        return false;
    }
    return stringContent.indexOf(pattern) === 0;
}
function capitalize(value) {
    const firstLetter = value.substr(0, 1);
    const rest = value.substr(1, value.length - 1);
    return firstLetter.toUpperCase() + rest.toLowerCase();
}
