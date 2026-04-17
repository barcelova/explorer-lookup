var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
import request from '../../services/request.js';
import { stripHashPrefix } from '../../utils/stripHashPrefix.js';
import { buildTransactionServiceUrl } from '../../services/transaction-apis.js';
import { BLOCKCHAINS } from '../../constants/blockchains.js';
import { TRANSACTION_APIS, TRANSACTION_ID_PLACEHOLDER } from '../../constants/api.js';
import CONFIG from '../../constants/config.js';
import { SupportedChains } from '../../constants/supported-chains.js';
// Base L2 chain IDs. 8453 = Base mainnet, 84532 = Base Sepolia testnet.
// Base uses the same Etherscan V2 multi-chain API as Ethereum — one
// API host serves every supported chain, with the chainid query
// parameter selecting the network.
const BASE_CHAIN_IDS = {
    [SupportedChains.Basemain]: 8453,
    [SupportedChains.Basesepolia]: 84532,
};
function getApiBaseURL(chain = SupportedChains.Basemain) {
    const chainId = BASE_CHAIN_IDS[chain];
    if (!chainId) {
        throw new Error(`Unsupported chain: ${chain}`);
    }
    return `https://api.etherscan.io/v2/api?chainid=${chainId}&module=proxy`;
}
function getTransactionServiceURL(chain) {
    const baseUrl = getApiBaseURL(chain);
    return `${baseUrl}&action=eth_getTransactionByHash&txhash=${TRANSACTION_ID_PLACEHOLDER}`;
}
function parsingFunction(_a) {
    return __awaiter(this, arguments, void 0, function* ({ jsonResponse, chain, key, keyPropertyName }) {
        const baseUrl = getApiBaseURL(chain);
        const getBlockByNumberServiceUrls = {
            serviceURL: {
                main: `${baseUrl}&action=eth_getBlockByNumber&boolean=true&tag=${TRANSACTION_ID_PLACEHOLDER}`,
                test: `${baseUrl}&action=eth_getBlockByNumber&boolean=true&tag=${TRANSACTION_ID_PLACEHOLDER}`
            }
        };
        const getBlockNumberServiceUrls = {
            serviceURL: {
                main: `${baseUrl}&action=eth_blockNumber`,
                test: `${baseUrl}&action=eth_blockNumber`
            }
        };
        function parseBaseScanResponse(jsonResponse, block) {
            const data = jsonResponse.result;
            const time = new Date(parseInt(block.timestamp, 16) * 1000);
            const issuingAddress = data.from;
            // Base mirrors Ethereum's 0x prefix convention for tx input calldata.
            const remoteHash = stripHashPrefix(data.input, BLOCKCHAINS.basemain.prefixes);
            // Like Ethereum, Base is an account-model chain — no UTXO revocation
            // via spent outputs. Revocation is tracked off-chain (StatusList2021
            // or application state).
            return {
                remoteHash,
                issuingAddress,
                time,
                revokedAddresses: []
            };
        }
        function getBaseScanBlock(jsonResponse, chain) {
            return __awaiter(this, void 0, void 0, function* () {
                const data = jsonResponse.result;
                const blockNumber = data.blockNumber;
                const requestUrl = buildTransactionServiceUrl({
                    explorerAPI: Object.assign(Object.assign({}, getBlockByNumberServiceUrls), { key,
                        keyPropertyName }),
                    transactionId: blockNumber,
                    chain
                });
                try {
                    const response = yield request({ url: requestUrl });
                    const responseData = JSON.parse(response);
                    const blockData = responseData.result;
                    yield checkBaseScanConfirmations(chain, blockNumber);
                    return blockData;
                }
                catch (err) {
                    throw new Error('Unable to get remote hash');
                }
            });
        }
        function checkBaseScanConfirmations(chain, blockNumber) {
            return __awaiter(this, void 0, void 0, function* () {
                const requestUrl = buildTransactionServiceUrl({
                    explorerAPI: Object.assign(Object.assign({}, getBlockNumberServiceUrls), { key,
                        keyPropertyName }),
                    chain
                });
                let response;
                try {
                    response = yield request({ url: requestUrl });
                }
                catch (err) {
                    throw new Error('Unable to get remote hash');
                }
                const responseData = JSON.parse(response);
                const currentBlockCount = responseData.result;
                if (currentBlockCount - blockNumber < CONFIG.MininumConfirmations) {
                    throw new Error('Not enough');
                }
                return currentBlockCount;
            });
        }
        const blockResponse = yield getBaseScanBlock(jsonResponse, chain);
        return parseBaseScanResponse(jsonResponse, blockResponse);
    });
}
export const explorerApi = {
    serviceURL: getTransactionServiceURL,
    serviceName: TRANSACTION_APIS.etherscan,
    parsingFunction,
    priority: -1
};
