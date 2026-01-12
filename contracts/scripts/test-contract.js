const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("Testing KineticDatasetLicenses contract...");

    // Load deployment info
    const deploymentPath = path.join(__dirname, "../deployments/mantleTestnet.json");
    if (!fs.existsSync(deploymentPath)) {
        console.error("Deployment file not found. Please deploy the contract first.");
        return;
    }

    const deploymentInfo = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));
    const contractAddress = deploymentInfo.contractAddress;

    // Get signers
    const [owner, contributor, buyer] = await ethers.getSigners();
    console.log("Owner:", owner.address);
    console.log("Contributor:", contributor.address);
    console.log("Buyer:", buyer.address);

    // Connect to the deployed contract
    const KineticDatasetLicenses = await ethers.getContractFactory("KineticDatasetLicenses");
    const contract = KineticDatasetLicenses.attach(contractAddress);

    try {
        // Test 1: Create a dataset
        console.log("\n--- Test 1: Creating a dataset ---");
        const sessionHash = "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef";
        const price = ethers.parseEther("0.01"); // 0.01 MNT
        const maxSupply = 100;

        const createTx = await contract.createDataset(
            sessionHash,
            price,
            maxSupply,
            contributor.address
        );
        await createTx.wait();
        console.log("Dataset created successfully!");

        // Get token ID
        const tokenId = await contract.getTokenIdByHash(sessionHash);
        console.log("Token ID:", tokenId.toString());

        // Test 2: Get dataset info
        console.log("\n--- Test 2: Getting dataset info ---");
        const datasetInfo = await contract.getDatasetInfo(tokenId);
        console.log("Dataset Info:");
        console.log("  Creator:", datasetInfo.creator);
        console.log("  Price:", ethers.formatEther(datasetInfo.price), "MNT");
        console.log("  Max Supply:", datasetInfo.maxSupply.toString());
        console.log("  Current Supply:", datasetInfo.currentSupply.toString());
        console.log("  Session Hash:", datasetInfo.sessionHash);

        // Test 3: Get contributor by hash
        console.log("\n--- Test 3: Getting contributor by hash ---");
        const contributorAddress = await contract.getContributorByHash(sessionHash);
        console.log("Contributor address:", contributorAddress);
        console.log("Matches expected:", contributorAddress === contributor.address);

        // Test 4: Buy license
        console.log("\n--- Test 4: Buying license ---");
        const buyAmount = 5;
        const totalPrice = price * BigInt(buyAmount);

        const buyTx = await contract.connect(buyer).buyLicense(tokenId, buyAmount, {
            value: totalPrice,
        });
        await buyTx.wait();
        console.log("License purchased successfully!");

        // Check buyer's balance
        const buyerBalance = await contract.balanceOf(buyer.address, tokenId);
        console.log("Buyer's license balance:", buyerBalance.toString());

        // Check updated dataset info
        const updatedInfo = await contract.getDatasetInfo(tokenId);
        console.log("Updated current supply:", updatedInfo.currentSupply.toString());

        // Test 5: Check creator funds
        console.log("\n--- Test 5: Checking creator funds ---");
        const creatorFunds = await contract.creatorFunds(tokenId);
        console.log("Creator funds:", ethers.formatEther(creatorFunds), "MNT");

        // Test 6: Withdraw creator funds
        console.log("\n--- Test 6: Withdrawing creator funds ---");
        const initialBalance = await ethers.provider.getBalance(contributor.address);
        console.log("Contributor initial balance:", ethers.formatEther(initialBalance), "MNT");

        const withdrawTx = await contract.connect(contributor).withdrawCreatorFunds(tokenId);
        await withdrawTx.wait();
        console.log("Creator funds withdrawn successfully!");

        const finalBalance = await ethers.provider.getBalance(contributor.address);
        console.log("Contributor final balance:", ethers.formatEther(finalBalance), "MNT");

        // Test 7: Check URI
        console.log("\n--- Test 7: Checking token URI ---");
        const tokenURI = await contract.uri(tokenId);
        console.log("Token URI:", tokenURI);

        console.log("\n✅ All tests passed successfully!");

    } catch (error) {
        console.error("❌ Test failed:", error.message);
        throw error;
    }
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });