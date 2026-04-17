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
exports.BlockchainExplorersWithSpentOutputInfo = exports.BaseTransactionAPIArray = exports.EthereumTransactionAPIArray = exports.BitcoinTransactionAPIArray = void 0;
exports.explorerFactory = explorerFactory;
exports.getTransactionFromApi = getTransactionFromApi;
const transaction_apis_js_1 = require("../services/transaction-apis.js");
const request_js_1 = __importDefault(require("../services/request.js"));
const etherscan_js_1 = require("./ethereum/etherscan.js");
const blockcypher_js_1 = require("./ethereum/blockcypher.js");
const etherscan_js_2 = require("./base/etherscan.js");
const blockstream_js_1 = require("./bitcoin/blockstream.js");
const blockcypher_js_2 = require("./bitcoin/blockcypher.js");
function explorerFactory(TransactionAPIArray) {
    return TransactionAPIArray
        .map(explorerAPI => ({
        getTxData: (transactionId, chain) => __awaiter(this, void 0, void 0, function* () { return yield getTransactionFromApi(explorerAPI, transactionId, chain); }),
        priority: explorerAPI.priority
    }));
}
function getTransactionFromApi(explorerAPI, transactionId, chain) {
    return __awaiter(this, void 0, void 0, function* () {
        const requestUrl = (0, transaction_apis_js_1.buildTransactionServiceUrl)({
            explorerAPI,
            transactionId,
            chain
        });
        try {
            console.log('calling getTransactionFromApi url:', requestUrl);
            const response = yield (0, request_js_1.default)({ url: requestUrl });
            return yield explorerAPI.parsingFunction(Object.assign({ jsonResponse: JSON.parse(response), chain }, explorerAPI));
        }
        catch (err) {
            console.log('getTransactionFromApi error', err);
            throw new Error('Unable to get remote hash');
        }
    });
}
const BitcoinTransactionAPIArray = [
    blockcypher_js_2.explorerApi,
    blockstream_js_1.explorerApi
];
exports.BitcoinTransactionAPIArray = BitcoinTransactionAPIArray;
const EthereumTransactionAPIArray = [
    etherscan_js_1.explorerApi,
    blockcypher_js_1.explorerApi
];
exports.EthereumTransactionAPIArray = EthereumTransactionAPIArray;
const BaseTransactionAPIArray = [
    etherscan_js_2.explorerApi
];
exports.BaseTransactionAPIArray = BaseTransactionAPIArray;
const BlockchainExplorersWithSpentOutputInfo = [
    blockcypher_js_2.explorerApi
];
exports.BlockchainExplorersWithSpentOutputInfo = BlockchainExplorersWithSpentOutputInfo;
