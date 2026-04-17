import request from '../../services/request.js';
import { stripHashPrefix } from '../../utils/stripHashPrefix.js';
import { buildTransactionServiceUrl } from '../../services/transaction-apis.js';
import { BLOCKCHAINS } from '../../constants/blockchains.js';
import { TRANSACTION_APIS, TRANSACTION_ID_PLACEHOLDER } from '../../constants/api.js';
import CONFIG from '../../constants/config.js';
import { SupportedChains } from '../../constants/supported-chains.js';
import { type TransactionData } from '../../models/transactionData';
import { type ExplorerAPI, type IParsingFunctionAPI } from '../../models/explorers';

// Base L2 chain IDs. 8453 = Base mainnet, 84532 = Base Sepolia testnet.
// Base uses the same Etherscan V2 multi-chain API as Ethereum — one
// API host serves every supported chain, with the chainid query
// parameter selecting the network.
const BASE_CHAIN_IDS: Partial<Record<SupportedChains, number>> = {
  [SupportedChains.Basemain]: 8453,
  [SupportedChains.Basesepolia]: 84532,
} as const;

function getApiBaseURL (chain: SupportedChains = SupportedChains.Basemain): string {
  const chainId = BASE_CHAIN_IDS[chain];
  if (!chainId) {
    throw new Error(`Unsupported chain: ${chain}`);
  }
  return `https://api.etherscan.io/v2/api?chainid=${chainId}&module=proxy`;
}

function getTransactionServiceURL (chain: SupportedChains): string {
  const baseUrl = getApiBaseURL(chain);
  return `${baseUrl}&action=eth_getTransactionByHash&txhash=${TRANSACTION_ID_PLACEHOLDER}`;
}

async function parsingFunction ({ jsonResponse, chain, key, keyPropertyName }: IParsingFunctionAPI): Promise<TransactionData> {
  const baseUrl = getApiBaseURL(chain);
  const getBlockByNumberServiceUrls: Partial<ExplorerAPI> = {
    serviceURL: {
      main: `${baseUrl}&action=eth_getBlockByNumber&boolean=true&tag=${TRANSACTION_ID_PLACEHOLDER}`,
      test: `${baseUrl}&action=eth_getBlockByNumber&boolean=true&tag=${TRANSACTION_ID_PLACEHOLDER}`
    }
  };
  const getBlockNumberServiceUrls: Partial<ExplorerAPI> = {
    serviceURL: {
      main: `${baseUrl}&action=eth_blockNumber`,
      test: `${baseUrl}&action=eth_blockNumber`
    }
  };

  function parseBaseScanResponse (jsonResponse, block): TransactionData {
    const data = jsonResponse.result;
    const time: Date = new Date(parseInt(block.timestamp, 16) * 1000);
    const issuingAddress: string = data.from;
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

  async function getBaseScanBlock (jsonResponse, chain: SupportedChains): Promise<any> {
    const data = jsonResponse.result;
    const blockNumber = data.blockNumber;
    const requestUrl = buildTransactionServiceUrl({
      explorerAPI: {
        ...getBlockByNumberServiceUrls,
        key,
        keyPropertyName
      } as ExplorerAPI,
      transactionId: blockNumber,
      chain
    });

    try {
      const response = await request({ url: requestUrl });
      const responseData = JSON.parse(response);
      const blockData = responseData.result;

      await checkBaseScanConfirmations(chain, blockNumber);
      return blockData;
    } catch (err) {
      throw new Error('Unable to get remote hash');
    }
  }

  async function checkBaseScanConfirmations (chain: SupportedChains, blockNumber: number): Promise<number> {
    const requestUrl: string = buildTransactionServiceUrl({
      explorerAPI: {
        ...getBlockNumberServiceUrls,
        key,
        keyPropertyName
      } as ExplorerAPI,
      chain
    });

    let response: string;
    try {
      response = await request({ url: requestUrl });
    } catch (err) {
      throw new Error('Unable to get remote hash');
    }

    const responseData = JSON.parse(response);
    const currentBlockCount: number = responseData.result;

    if (currentBlockCount - blockNumber < CONFIG.MininumConfirmations) {
      throw new Error('Not enough');
    }
    return currentBlockCount;
  }

  const blockResponse = await getBaseScanBlock(jsonResponse, chain);
  return parseBaseScanResponse(jsonResponse, blockResponse);
}

export const explorerApi: ExplorerAPI = {
  serviceURL: getTransactionServiceURL,
  serviceName: TRANSACTION_APIS.etherscan,
  parsingFunction,
  priority: -1
};
