"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.explorerApi = void 0;
const stripHashPrefix_js_1 = require("../../utils/stripHashPrefix.js");
const date_js_1 = require("../../utils/date.js");
const api_js_1 = require("../../constants/api.js");
const config_js_1 = __importDefault(require("../../constants/config.js"));
const blockchains_js_1 = require("../../constants/blockchains.js");
// TODO: use tests/explorers/mocks/mockBlockcypher as type
function parsingFunction({ jsonResponse }) {
    if (jsonResponse.confirmations < config_js_1.default.MininumConfirmations) {
        throw new Error('Number of transaction confirmations were less than the minimum required, according to Blockcypher API');
    }
    const time = (0, date_js_1.dateToUnixTimestamp)(jsonResponse.received);
    const outputs = jsonResponse.outputs;
    const lastOutput = outputs[outputs.length - 1];
    const issuingAddress = jsonResponse.inputs[0].addresses[0];
    const remoteHash = (0, stripHashPrefix_js_1.stripHashPrefix)(lastOutput.script, blockchains_js_1.BLOCKCHAINS.bitcoin.prefixes);
    const revokedAddresses = outputs
        .filter(output => !!output.spent_by)
        .map(output => output.addresses[0]);
    return {
        remoteHash,
        issuingAddress,
        time,
        revokedAddresses
    };
}
const serviceURL = {
    main: `https://api.blockcypher.com/v1/btc/main/txs/${api_js_1.TRANSACTION_ID_PLACEHOLDER}?limit=500`,
    test: `https://api.blockcypher.com/v1/btc/test3/txs/${api_js_1.TRANSACTION_ID_PLACEHOLDER}?limit=500`
};
exports.explorerApi = {
    serviceURL,
    serviceName: api_js_1.TRANSACTION_APIS.blockcypher,
    parsingFunction,
    priority: -1
};
