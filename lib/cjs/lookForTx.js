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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getExplorersByChain = getExplorersByChain;
exports.runPromiseRace = runPromiseRace;
exports.default = lookForTx;
const blockchains_js_1 = require("./constants/blockchains.js");
const config_js_1 = __importDefault(require("./constants/config.js"));
const supported_chains_js_1 = require("./constants/supported-chains.js");
const index_js_1 = require("./explorers/index.js");
function getExplorersByChain(chain, explorerAPIs) {
    var _a;
    switch (chain) {
        case blockchains_js_1.BLOCKCHAINS[supported_chains_js_1.SupportedChains.Bitcoin].code:
        case blockchains_js_1.BLOCKCHAINS[supported_chains_js_1.SupportedChains.Regtest].code:
        case blockchains_js_1.BLOCKCHAINS[supported_chains_js_1.SupportedChains.Testnet].code:
        case blockchains_js_1.BLOCKCHAINS[supported_chains_js_1.SupportedChains.Mocknet].code:
            return explorerAPIs.bitcoin;
        case blockchains_js_1.BLOCKCHAINS[supported_chains_js_1.SupportedChains.Ethmain].code:
        case blockchains_js_1.BLOCKCHAINS[supported_chains_js_1.SupportedChains.Ethropst].code:
        case blockchains_js_1.BLOCKCHAINS[supported_chains_js_1.SupportedChains.Ethrinkeby].code:
        case blockchains_js_1.BLOCKCHAINS[supported_chains_js_1.SupportedChains.Ethgoerli].code:
        case blockchains_js_1.BLOCKCHAINS[supported_chains_js_1.SupportedChains.Ethsepolia].code:
            return explorerAPIs.ethereum;
        case blockchains_js_1.BLOCKCHAINS[supported_chains_js_1.SupportedChains.Basemain].code:
        case blockchains_js_1.BLOCKCHAINS[supported_chains_js_1.SupportedChains.Basesepolia].code:
            return explorerAPIs.base;
        default:
            if (!((_a = explorerAPIs.custom) === null || _a === void 0 ? void 0 : _a.length)) {
                throw new Error('Chain is not natively supported. Use custom explorers to retrieve tx data.');
            }
            return explorerAPIs.custom;
    }
}
function runPromiseRace(promises) {
    return __awaiter(this, void 0, void 0, function* () {
        return new Promise((resolve, reject) => {
            if (!promises.length) {
                reject(new Error('No explorers configured'));
                return;
            }
            let pending = promises.length;
            let resolved = false;
            const markFailure = () => {
                pending -= 1;
                if (!resolved && pending === 0) {
                    reject(new Error('Could not confirm transaction data.'));
                }
            };
            const isValidResponse = (res) => {
                return !!res && !!res.issuingAddress && !!res.remoteHash;
            };
            for (const p of promises) {
                p.then(res => {
                    if (resolved)
                        return;
                    if (!isValidResponse(res)) {
                        markFailure();
                        return;
                    }
                    // First valid answer wins
                    resolved = true;
                    resolve(res);
                })
                    .catch(() => {
                    // HTTP errors, thrown errors, etc.
                    if (resolved)
                        return;
                    markFailure();
                });
            }
        });
    });
}
function buildQueuePromises(queue, transactionId, chain) {
    if (config_js_1.default.MinimumBlockchainExplorers < 0 || config_js_1.default.MinimumBlockchainExplorers > queue.length) {
        throw new Error('Invalid application configuration; check the CONFIG.MinimumBlockchainExplorers configuration value');
    }
    const promises = [];
    const limit = config_js_1.default.Race ? queue.length : config_js_1.default.MinimumBlockchainExplorers;
    for (let i = 0; i < limit; i++) {
        promises.push(queue[i].getTxData(transactionId, chain));
    }
    return promises;
}
function buildPromiseRacesQueue({ defaultAPIs, customAPIs }) {
    const promiseRaceQueue = [defaultAPIs];
    if (customAPIs === null || customAPIs === void 0 ? void 0 : customAPIs.length) {
        const priority = customAPIs[0].priority;
        promiseRaceQueue.splice(priority, 0, customAPIs);
    }
    const apisCount = defaultAPIs.concat(customAPIs).length;
    if (config_js_1.default.MinimumBlockchainExplorers < 0 || config_js_1.default.MinimumBlockchainExplorers > apisCount) {
        throw new Error('Invalid application configuration; check the CONFIG.MinimumBlockchainExplorers configuration value');
    }
    return promiseRaceQueue;
}
function runQueueByIndex(queues, index, transactionId, chain) {
    return __awaiter(this, void 0, void 0, function* () {
        try {
            const race = buildQueuePromises(queues[index], transactionId, chain);
            return yield runPromiseRace(race);
        }
        catch (err) {
            if (index < queues.length - 1) {
                index++;
                return yield runQueueByIndex(queues, index, transactionId, chain);
            }
            throw err;
        }
    });
}
function lookForTx(_a) {
    return __awaiter(this, arguments, void 0, function* ({ transactionId, chain, explorerAPIs = [] }) {
        const preparedExplorerAPIs = (0, index_js_1.prepareExplorerAPIs)(explorerAPIs);
        const lookupQueues = buildPromiseRacesQueue({
            defaultAPIs: getExplorersByChain(chain, preparedExplorerAPIs),
            customAPIs: preparedExplorerAPIs.custom
        });
        // Run queue
        const currentQueueProcessedIndex = 0;
        return yield runQueueByIndex(lookupQueues, currentQueueProcessedIndex, transactionId, chain);
    });
}
