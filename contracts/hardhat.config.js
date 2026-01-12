require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
    solidity: {
        version: "0.8.19",
        settings: {
            optimizer: {
                enabled: true,
                runs: 200,
            },
        },
    },
    networks: {
        hardhat: {
            chainId: 1337,
        },
        mantleSepolia: {
            url: process.env.MANTLE_SEPOLIA_RPC_URL || "https://rpc.sepolia.mantle.xyz",
            chainId: parseInt(process.env.MANTLE_SEPOLIA_CHAIN_ID || "5003"),
            accounts: process.env.PRIVATE_KEY ? [process.env.PRIVATE_KEY] : [],
            // Use dynamic gas pricing instead of fixed
            // gasPrice: 1000000000, // 1 gwei
            gas: 2000000, // Reduced gas limit
        },
    },
    etherscan: {
        apiKey: {
            mantleSepolia: process.env.MANTLE_API_KEY || "placeholder",
        },
        customChains: [
            {
                network: "mantleSepolia",
                chainId: 5003,
                urls: {
                    apiURL: process.env.MANTLE_SEPOLIA_EXPLORER_URL ? `${process.env.MANTLE_SEPOLIA_EXPLORER_URL}/api` : "https://explorer.sepolia.mantle.xyz/api",
                    browserURL: process.env.MANTLE_SEPOLIA_EXPLORER_URL || "https://explorer.sepolia.mantle.xyz",
                },
            },
        ],
    },
    gasReporter: {
        enabled: process.env.REPORT_GAS !== undefined,
        currency: "USD",
    },
};