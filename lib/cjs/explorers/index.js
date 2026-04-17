"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.overwriteDefaultExplorers = overwriteDefaultExplorers;
exports.getDefaultExplorers = getDefaultExplorers;
exports.getRPCExplorers = getRPCExplorers;
exports.prepareExplorerAPIs = prepareExplorerAPIs;
const explorer_js_1 = require("./explorer.js");
const api_js_1 = require("../constants/api.js");
const ethereum_js_1 = require("./rpc/ethereum.js");
const bitcoin_js_1 = require("./rpc/bitcoin.js");
function validateOverwritingExplorer(explorerAPI) {
    if (explorerAPI.key && !explorerAPI.keyPropertyName) {
        throw new Error(`Property keyPropertyName is not set for ${explorerAPI.serviceName}. Cannot pass the key property to the service.`);
    }
    return true;
}
function overwriteDefaultExplorers(explorerAPIs = [], defaultExplorers = []) {
    // Keep only custom explorers that have a valid serviceName and exist in TRANSACTION_APIS
    const validCustomExplorers = explorerAPIs.filter(explorer => explorer &&
        explorer.serviceName &&
        api_js_1.TRANSACTION_APIS[explorer.serviceName]);
    if (!validCustomExplorers.length) {
        return defaultExplorers;
    }
    return defaultExplorers.map(defaultExplorer => {
        const customIndex = validCustomExplorers.findIndex(custom => custom.serviceName === defaultExplorer.serviceName);
        if (customIndex === -1) {
            // No custom override for this default
            return defaultExplorer;
        }
        const customExplorer = validCustomExplorers[customIndex];
        if (!validateOverwritingExplorer(customExplorer)) {
            // Invalid override, keep default
            return defaultExplorer;
        }
        // Remove the source from the original explorerAPIs array immediately
        const originalIndex = explorerAPIs.findIndex(explorer => explorer && explorer.serviceName === customExplorer.serviceName);
        if (originalIndex > -1) {
            explorerAPIs.splice(originalIndex, 1);
        }
        // Also remove from the local validCustomExplorers cache so we do not reuse it
        validCustomExplorers.splice(customIndex, 1);
        // Return an overwritten copy
        return Object.assign({}, defaultExplorer, customExplorer);
    });
}
function getDefaultExplorers(explorerAPIs) {
    return {
        bitcoin: (0, explorer_js_1.explorerFactory)(overwriteDefaultExplorers(explorerAPIs, explorer_js_1.BitcoinTransactionAPIArray)),
        ethereum: (0, explorer_js_1.explorerFactory)(overwriteDefaultExplorers(explorerAPIs, explorer_js_1.EthereumTransactionAPIArray)),
        base: (0, explorer_js_1.explorerFactory)(overwriteDefaultExplorers(explorerAPIs, explorer_js_1.BaseTransactionAPIArray))
    };
}
function rpcFactory(explorerAPIs) {
    return explorerAPIs.map(explorerAPI => {
        if (!explorerAPI.parsingFunction) {
            explorerAPI.parsingFunction = explorerAPI.chainType === 'btc' ? bitcoin_js_1.bitcoinRPCParsingFunction : ethereum_js_1.ethereumRPCParsingFunction;
        }
        return explorerAPI;
    }).map(explorerAPI => ({
        getTxData: (transactionId) => __awaiter(this, void 0, void 0, function* () {
            return yield explorerAPI.parsingFunction(Object.assign(Object.assign({}, explorerAPI), { transactionId }));
        }),
        priority: explorerAPI.priority
    }));
}
function getRPCExplorers(customExplorerAPIs) {
    return {
        custom: rpcFactory(customExplorerAPIs)
    };
}
function prepareExplorerAPIs(customExplorerAPIs) {
    const { bitcoin, ethereum, base } = getDefaultExplorers(customExplorerAPIs);
    const { custom: rpcCustomExplorers } = getRPCExplorers(customExplorerAPIs.filter(e => e.apiType === 'rpc'));
    const restCustomExplorers = (0, explorer_js_1.explorerFactory)(customExplorerAPIs.filter(e => e.apiType !== 'rpc'));
    return {
        bitcoin,
        ethereum,
        base,
        custom: [
            ...rpcCustomExplorers,
            ...restCustomExplorers
        ]
    };
}
