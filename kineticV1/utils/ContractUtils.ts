/**
 * Contract interaction utilities
 * Simplified contract interaction functions for the mobile app
 */

/**
 * Generate function selector from function signature
 */
export function getFunctionSelector(signature: string): string {
    // Simple hash function for function selectors
    // In production, use proper keccak256 from ethers or web3
    let hash = 0;
    for (let i = 0; i < signature.length; i++) {
        const char = signature.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
    }

    // Convert to 4-byte hex selector
    const selector = (Math.abs(hash) % 0xFFFFFFFF).toString(16).padStart(8, '0');
    return '0x' + selector.slice(0, 8);
}

/**
 * Encode string parameter for contract calls
 */
export function encodeString(value: string): string {
    // Simplified string encoding
    // In production, use proper ABI encoding
    const hex = Buffer.from(value, 'utf8').toString('hex');
    return hex.padEnd(64, '0'); // Pad to 32 bytes
}

/**
 * Encode uint256 parameter for contract calls
 */
export function encodeUint256(value: string | number): string {
    // Convert to hex and pad to 32 bytes
    const num = typeof value === 'string' ? parseInt(value) : value;
    return num.toString(16).padStart(64, '0');
}

/**
 * Encode address parameter for contract calls
 */
export function encodeAddress(address: string): string {
    // Remove 0x prefix and pad to 32 bytes
    const cleanAddress = address.replace('0x', '');
    return cleanAddress.padStart(64, '0');
}

/**
 * Generate a deterministic token ID from session hash
 */
export function generateTokenId(sessionHash: string): string {
    // Simple deterministic hash-to-number conversion
    let hash = 0;
    for (let i = 0; i < sessionHash.length; i++) {
        const char = sessionHash.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString();
}

/**
 * Parse address from contract call result
 */
export function parseAddress(data: string): string {
    // Extract address from the last 40 characters (20 bytes)
    const cleanData = data.replace('0x', '');
    const address = cleanData.slice(-40);
    return '0x' + address;
}

/**
 * Parse uint256 from contract call result
 */
export function parseUint256(data: string): string {
    // Convert hex to decimal
    const cleanData = data.replace('0x', '');
    return parseInt(cleanData, 16).toString();
}

/**
 * Create transaction data for contract function call
 */
export function createTransactionData(
    functionName: string,
    params: Array<{ type: 'string' | 'uint256' | 'address'; value: string }>
): string {
    // Function selectors for our contract functions
    const functionSelectors: { [key: string]: string } = {
        'createDataset': getFunctionSelector('createDataset(string,uint256,uint256,address)'),
        'getTokenIdByHash': getFunctionSelector('getTokenIdByHash(string)'),
        'getContributorByHash': getFunctionSelector('getContributorByHash(string)'),
        'getDatasetInfo': getFunctionSelector('getDatasetInfo(uint256)'),
        'balanceOf': getFunctionSelector('balanceOf(address,uint256)'),
        'buyLicense': getFunctionSelector('buyLicense(uint256,uint256)')
    };

    const selector = functionSelectors[functionName];
    if (!selector) {
        throw new Error(`Unknown function: ${functionName}`);
    }

    // Encode parameters
    let encodedParams = '';
    for (const param of params) {
        switch (param.type) {
            case 'string':
                encodedParams += encodeString(param.value);
                break;
            case 'uint256':
                encodedParams += encodeUint256(param.value);
                break;
            case 'address':
                encodedParams += encodeAddress(param.value);
                break;
            default:
                throw new Error(`Unsupported parameter type: ${param.type}`);
        }
    }

    return selector + encodedParams;
}

/**
 * Estimate gas for a transaction
 */
export function estimateGas(functionName: string): string {
    // Simple gas estimates for our functions
    const gasEstimates: { [key: string]: number } = {
        'createDataset': 300000,
        'getTokenIdByHash': 100000,
        'getContributorByHash': 100000,
        'getDatasetInfo': 100000,
        'balanceOf': 100000,
        'buyLicense': 300000
    };

    const gas = gasEstimates[functionName] || 100000;
    return '0x' + gas.toString(16);
}