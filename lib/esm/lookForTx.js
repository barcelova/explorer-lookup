var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
import { BLOCKCHAINS } from './constants/blockchains.js';
import CONFIG from './constants/config.js';
import { SupportedChains } from './constants/supported-chains.js';
import { prepareExplorerAPIs } from './explorers/index.js';
export function getExplorersByChain(chain, explorerAPIs) {
    var _a;
    switch (chain) {
        case BLOCKCHAINS[SupportedChains.Bitcoin].code:
        case BLOCKCHAINS[SupportedChains.Regtest].code:
        case BLOCKCHAINS[SupportedChains.Testnet].code:
        case BLOCKCHAINS[SupportedChains.Mocknet].code:
            return explorerAPIs.bitcoin;
        case BLOCKCHAINS[SupportedChains.Ethmain].code:
        case BLOCKCHAINS[SupportedChains.Ethropst].code:
        case BLOCKCHAINS[SupportedChains.Ethrinkeby].code:
        case BLOCKCHAINS[SupportedChains.Ethgoerli].code:
        case BLOCKCHAINS[SupportedChains.Ethsepolia].code:
            return explorerAPIs.ethereum;
        case BLOCKCHAINS[SupportedChains.Basemain].code:
        case BLOCKCHAINS[SupportedChains.Basesepolia].code:
            return explorerAPIs.base;
        default:
            if (!((_a = explorerAPIs.custom) === null || _a === void 0 ? void 0 : _a.length)) {
                throw new Error('Chain is not natively supported. Use custom explorers to retrieve tx data.');
            }
            return explorerAPIs.custom;
    }
}
export function runPromiseRace(promises) {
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
    if (CONFIG.MinimumBlockchainExplorers < 0 || CONFIG.MinimumBlockchainExplorers > queue.length) {
        throw new Error('Invalid application configuration; check the CONFIG.MinimumBlockchainExplorers configuration value');
    }
    const promises = [];
    const limit = CONFIG.Race ? queue.length : CONFIG.MinimumBlockchainExplorers;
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
    if (CONFIG.MinimumBlockchainExplorers < 0 || CONFIG.MinimumBlockchainExplorers > apisCount) {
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
export default function lookForTx(_a) {
    return __awaiter(this, arguments, void 0, function* ({ transactionId, chain, explorerAPIs = [] }) {
        const preparedExplorerAPIs = prepareExplorerAPIs(explorerAPIs);
        const lookupQueues = buildPromiseRacesQueue({
            defaultAPIs: getExplorersByChain(chain, preparedExplorerAPIs),
            customAPIs: preparedExplorerAPIs.custom
        });
        // Run queue
        const currentQueueProcessedIndex = 0;
        return yield runQueueByIndex(lookupQueues, currentQueueProcessedIndex, transactionId, chain);
    });
}
