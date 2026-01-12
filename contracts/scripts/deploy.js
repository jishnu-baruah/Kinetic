const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("Deploying KineticDatasetLicenses contract to Mantle Testnet...");

    // Get the deployer account
    const [deployer] = await ethers.getSigners();
    console.log("Deploying contracts with the account:", deployer.address);
    console.log("Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)));

    // Set treasury address (can be the deployer for now, should be updated later)
    const treasuryAddress = process.env.TREASURY_ADDRESS || deployer.address;
    console.log("Treasury address:", treasuryAddress);

    // Deploy the contract
    const KineticDatasetLicenses = await ethers.getContractFactory("KineticDatasetLicenses");
    const contract = await KineticDatasetLicenses.deploy(treasuryAddress);

    await contract.waitForDeployment();

    const contractAddress = await contract.getAddress();
    console.log("KineticDatasetLicenses deployed to:", contractAddress);
    console.log("Transaction hash:", contract.deploymentTransaction().hash);

    // Save deployment info
    const deploymentInfo = {
        network: "mantleTestnet",
        contractAddress: contractAddress,
        treasuryAddress: treasuryAddress,
        deployerAddress: deployer.address,
        transactionHash: contract.deploymentTransaction().hash,
        deployedAt: new Date().toISOString(),
        chainId: 5003,
        rpcUrl: "https://rpc.sepolia.mantle.xyz",
        explorerUrl: `https://explorer.sepolia.mantle.xyz/address/${contractAddress}`,
    };

    // Write deployment info to file
    const deploymentPath = path.join(__dirname, "../deployments");
    if (!fs.existsSync(deploymentPath)) {
        fs.mkdirSync(deploymentPath, { recursive: true });
    }

    fs.writeFileSync(
        path.join(deploymentPath, "mantleTestnet.json"),
        JSON.stringify(deploymentInfo, null, 2)
    );

    console.log("Deployment info saved to deployments/mantleTestnet.json");

    // Generate environment variables for frontend and mobile app
    const envVars = `
# Kinetic Dataset Contract - Mantle Testnet
NEXT_PUBLIC_CONTRACT_ADDRESS=${contractAddress}
NEXT_PUBLIC_CHAIN_ID=5003
NEXT_PUBLIC_RPC_URL=https://rpc.sepolia.mantle.xyz
NEXT_PUBLIC_EXPLORER_URL=https://explorer.sepolia.mantle.xyz

# For React Native app
EXPO_PUBLIC_CONTRACT_ADDRESS=${contractAddress}
EXPO_PUBLIC_CHAIN_ID=5003
EXPO_PUBLIC_RPC_URL=https://rpc.sepolia.mantle.xyz
EXPO_PUBLIC_EXPLORER_URL=https://explorer.sepolia.mantle.xyz
`;

    fs.writeFileSync(path.join(__dirname, "../contract-env.txt"), envVars);
    console.log("Environment variables saved to contract-env.txt");

    // Wait for a few block confirmations before verification
    console.log("Waiting for block confirmations...");
    await contract.deploymentTransaction().wait(5);

    console.log("Deployment completed successfully!");
    console.log("\nNext steps:");
    console.log("1. Copy the environment variables from contract-env.txt to your frontend/.env and mobile app .env files");
    console.log("2. Verify the contract on the explorer (optional):");
    console.log(`   npx hardhat verify --network mantleTestnet ${contractAddress} "${treasuryAddress}"`);
    console.log("3. Test the contract functions using the provided test scripts");
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });