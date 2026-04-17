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
exports.explorerApi = void 0;
const request_js_1 = __importDefault(require("../../services/request.js"));
const stripHashPrefix_js_1 = require("../../utils/stripHashPrefix.js");
const transaction_apis_js_1 = require("../../services/transaction-apis.js");
const blockchains_js_1 = require("../../constants/blockchains.js");
const api_js_1 = require("../../constants/api.js");
const config_js_1 = __importDefault(require("../../constants/config.js"));
const supported_chains_js_1 = require("../../constants/supported-chains.js");
const ETHEREUM_CHAIN_IDS = {
    [supported_chains_js_1.SupportedChains.Ethmain]: 1,
    [supported_chains_js_1.SupportedChains.Ethgoerli]: 5,
    [supported_chains_js_1.SupportedChains.Ethsepolia]: 11155111,
};
function getApiBaseURL(chain = supported_chains_js_1.SupportedChains.Ethmain) {
    const chainId = ETHEREUM_CHAIN_IDS[chain];
    if (!chainId) {
        throw new Error(`Unsupported chain: ${chain}`);
    }
    return `https://api.etherscan.io/v2/api?chainid=${chainId}&module=proxy`;
}
function getTransactionServiceURL(chain) {
    const baseUrl = getApiBaseURL(chain);
    return `${baseUrl}&action=eth_getTransactionByHash&txhash=${api_js_1.TRANSACTION_ID_PLACEHOLDER}`;
}
// TODO: use tests/explorers/mocks/mockEtherscanResponse as type
function parsingFunction(_a) {
    return __awaiter(this, arguments, void 0, function* ({ jsonResponse, chain, key, keyPropertyName }) {
        const baseUrl = getApiBaseURL(chain);
        const getBlockByNumberServiceUrls = {
            serviceURL: {
                main: `${baseUrl}&action=eth_getBlockByNumber&boolean=true&tag=${api_js_1.TRANSACTION_ID_PLACEHOLDER}`,
                test: `${baseUrl}&action=eth_getBlockByNumber&boolean=true&tag=${api_js_1.TRANSACTION_ID_PLACEHOLDER}`
            }
        };
        const getBlockNumberServiceUrls = {
            serviceURL: {
                main: `${baseUrl}&action=eth_blockNumber`,
                test: `${baseUrl}&action=eth_blockNumber`
            }
        };
        function parseEtherScanResponse(jsonResponse, block) {
            const data = jsonResponse.result;
            const time = new Date(parseInt(block.timestamp, 16) * 1000);
            const issuingAddress = data.from;
            const remoteHash = (0, stripHashPrefix_js_1.stripHashPrefix)(data.input, blockchains_js_1.BLOCKCHAINS.ethmain.prefixes); // remove '0x'
            // The method of checking revocations by output spent do not work with Ethereum.
            // There are no input/outputs, only balances.
            return {
                remoteHash,
                issuingAddress,
                time,
                revokedAddresses: []
            };
        }
        function getEtherScanBlock(jsonResponse, chain) {
            return __awaiter(this, void 0, void 0, function* () {
                const data = jsonResponse.result;
                const blockNumber = data.blockNumber;
                const requestUrl = (0, transaction_apis_js_1.buildTransactionServiceUrl)({
                    explorerAPI: Object.assign(Object.assign({}, getBlockByNumberServiceUrls), { key,
                        keyPropertyName }),
                    transactionId: blockNumber,
                    chain
                });
                try {
                    const response = yield (0, request_js_1.default)({ url: requestUrl });
                    const responseData = JSON.parse(response);
                    const blockData = responseData.result;
                    yield checkEtherScanConfirmations(chain, blockNumber);
                    return blockData;
                }
                catch (err) {
                    throw new Error('Unable to get remote hash');
                }
            });
        }
        function checkEtherScanConfirmations(chain, blockNumber) {
            return __awaiter(this, void 0, void 0, function* () {
                const requestUrl = (0, transaction_apis_js_1.buildTransactionServiceUrl)({
                    explorerAPI: Object.assign(Object.assign({}, getBlockNumberServiceUrls), { key,
                        keyPropertyName }),
                    chain
                });
                let response;
                try {
                    response = yield (0, request_js_1.default)({ url: requestUrl });
                }
                catch (err) {
                    // TODO: not tested?
                    console.log('checkEtherScanConfirmations error', err);
                    throw new Error('Unable to get remote hash');
                }
                const responseData = JSON.parse(response);
                const currentBlockCount = responseData.result;
                if (currentBlockCount - blockNumber < config_js_1.default.MininumConfirmations) {
                    // TODO: not tested
                    throw new Error('Not enough');
                }
                return currentBlockCount;
            });
        }
        // Parse block to get timestamp first, then create TransactionData
        const blockResponse = yield getEtherScanBlock(jsonResponse, chain);
        return parseEtherScanResponse(jsonResponse, blockResponse);
    });
}
exports.explorerApi = {
    serviceURL: getTransactionServiceURL,
    serviceName: api_js_1.TRANSACTION_APIS.etherscan,
    parsingFunction,
    priority: -1
};
