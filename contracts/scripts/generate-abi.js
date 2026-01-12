const fs = require("fs");
const path = require("path");

async function main() {
    console.log("Generating ABI file...");

    // Read the compiled contract artifact
    const artifactPath = path.join(__dirname, "../artifacts/contracts/KineticDatasetLicenses.sol/KineticDatasetLicenses.json");

    if (!fs.existsSync(artifactPath)) {
        console.error("Contract artifact not found. Please compile the contract first with 'npm run compile'");
        return;
    }

    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));

    // Extract ABI
    const abi = artifact.abi;

    // Write ABI to file
    const abiPath = path.join(__dirname, "../KineticDatasetLicenses.abi.json");
    fs.writeFileSync(abiPath, JSON.stringify(abi, null, 2));

    console.log("ABI file generated at:", abiPath);

    // Also create a TypeScript interface file for frontend
    const tsInterface = `// Auto-generated TypeScript interface for KineticDatasetLicenses contract
export const KINETIC_DATASET_LICENSES_ABI = ${JSON.stringify(abi, null, 2)} as const;

export interface DatasetInfo {
  creator: string;
  price: bigint;
  maxSupply: bigint;
  currentSupply: bigint;
  sessionHash: string;
  exists: boolean;
}

export interface ContractAddresses {
  mantleTestnet: string;
  mantleMainnet?: string;
}

// Contract addresses (update after deployment)
export const CONTRACT_ADDRESSES: ContractAddresses = {
  mantleTestnet: process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || "",
  // mantleMainnet: "0x..." // Add when deployed to mainnet
};

// Network configuration
export const NETWORK_CONFIG = {
  mantleTestnet: {
    chainId: 5003,
    name: "Mantle Sepolia Testnet",
    rpcUrl: "https://rpc.sepolia.mantle.xyz",
    explorerUrl: "https://explorer.sepolia.mantle.xyz",
    nativeCurrency: {
      name: "MNT",
      symbol: "MNT",
      decimals: 18,
    },
  },
  mantleMainnet: {
    chainId: 5000,
    name: "Mantle",
    rpcUrl: "https://rpc.mantle.xyz",
    explorerUrl: "https://explorer.mantle.xyz",
    nativeCurrency: {
      name: "MNT",
      symbol: "MNT",
      decimals: 18,
    },
  },
};
`;

    const tsPath = path.join(__dirname, "../KineticDatasetLicenses.types.ts");
    fs.writeFileSync(tsPath, tsInterface);

    console.log("TypeScript interface generated at:", tsPath);
    console.log("\nFiles generated:");
    console.log("- KineticDatasetLicenses.abi.json (for general use)");
    console.log("- KineticDatasetLicenses.types.ts (for TypeScript projects)");
    console.log("\nCopy these files to your frontend/mobile app projects as needed.");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });