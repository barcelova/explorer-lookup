"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.safelyAppendUrlParameter = safelyAppendUrlParameter;
function safelyAppendUrlParameter(url, parameterKey, parameterValue) {
    const separator = url.includes('?') ? '&' : '?';
    return `${url}${separator}${parameterKey}=${parameterValue}`;
}
