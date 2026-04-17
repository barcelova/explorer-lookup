var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
import { BitcoinTransactionAPIArray as BitcoinExplorers, EthereumTransactionAPIArray as EthereumExplorers, BaseTransactionAPIArray as BaseExplorers, explorerFactory } from './explorer.js';
import { TRANSACTION_APIS } from '../constants/api.js';
import { ethereumRPCParsingFunction } from './rpc/ethereum.js';
import { bitcoinRPCParsingFunction } from './rpc/bitcoin.js';
function validateOverwritingExplorer(explorerAPI) {
    if (explorerAPI.key && !explorerAPI.keyPropertyName) {
        throw new Error(`Property keyPropertyName is not set for ${explorerAPI.serviceName}. Cannot pass the key property to the service.`);
    }
    return true;
}
export function overwriteDefaultExplorers(explorerAPIs = [], defaultExplorers = []) {
    // Keep only custom explorers that have a valid serviceName and exist in TRANSACTION_APIS
    const validCustomExplorers = explorerAPIs.filter(explorer => explorer &&
        explorer.serviceName &&
        TRANSACTION_APIS[explorer.serviceName]);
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
export function getDefaultExplorers(explorerAPIs) {
    return {
        bitcoin: explorerFactory(overwriteDefaultExplorers(explorerAPIs, BitcoinExplorers)),
        ethereum: explorerFactory(overwriteDefaultExplorers(explorerAPIs, EthereumExplorers)),
        base: explorerFactory(overwriteDefaultExplorers(explorerAPIs, BaseExplorers))
    };
}
function rpcFactory(explorerAPIs) {
    return explorerAPIs.map(explorerAPI => {
        if (!explorerAPI.parsingFunction) {
            explorerAPI.parsingFunction = explorerAPI.chainType === 'btc' ? bitcoinRPCParsingFunction : ethereumRPCParsingFunction;
        }
        return explorerAPI;
    }).map(explorerAPI => ({
        getTxData: (transactionId) => __awaiter(this, void 0, void 0, function* () {
            return yield explorerAPI.parsingFunction(Object.assign(Object.assign({}, explorerAPI), { transactionId }));
        }),
        priority: explorerAPI.priority
    }));
}
export function getRPCExplorers(customExplorerAPIs) {
    return {
        custom: rpcFactory(customExplorerAPIs)
    };
}
export function prepareExplorerAPIs(customExplorerAPIs) {
    const { bitcoin, ethereum, base } = getDefaultExplorers(customExplorerAPIs);
    const { custom: rpcCustomExplorers } = getRPCExplorers(customExplorerAPIs.filter(e => e.apiType === 'rpc'));
    const restCustomExplorers = explorerFactory(customExplorerAPIs.filter(e => e.apiType !== 'rpc'));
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
