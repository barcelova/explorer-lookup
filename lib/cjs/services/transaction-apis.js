"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildTransactionServiceUrl = buildTransactionServiceUrl;
const api_js_1 = require("../constants/api.js");
const url_js_1 = require("../utils/url.js");
const blockchains_js_1 = require("../constants/blockchains.js");
function appendApiIdentifier(url, explorerAPI) {
    if (!explorerAPI.key) {
        return url;
    }
    if (explorerAPI.key && !explorerAPI.keyPropertyName) {
        throw new Error(`No keyPropertyName defined for explorerAPI ${explorerAPI.serviceName}`);
    }
    return (0, url_js_1.safelyAppendUrlParameter)(url, explorerAPI.keyPropertyName, explorerAPI.key);
}
function buildTransactionServiceUrl({ explorerAPI, transactionIdPlaceholder = api_js_1.TRANSACTION_ID_PLACEHOLDER, transactionId = '', chain }) {
    const { serviceURL } = explorerAPI;
    let apiUrl;
    if (typeof serviceURL === 'string') {
        apiUrl = serviceURL;
    }
    else if (typeof serviceURL === 'object') {
        const isTestApi = chain ? (0, blockchains_js_1.isTestChain)(chain) : false;
        apiUrl = isTestApi ? serviceURL.test : serviceURL.main;
    }
    else if (typeof serviceURL === 'function') {
        apiUrl = serviceURL(chain);
    }
    else {
        throw new Error(`serviceURL is an unexpected type for explorerAPI ${explorerAPI.serviceName}`);
    }
    apiUrl = apiUrl.replace(transactionIdPlaceholder, transactionId);
    apiUrl = appendApiIdentifier(apiUrl, explorerAPI);
    return apiUrl;
}
