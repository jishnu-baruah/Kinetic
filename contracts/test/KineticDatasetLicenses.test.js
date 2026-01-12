const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("KineticDatasetLicenses", function () {
    let contract;
    let owner, treasury, contributor, buyer;
    let sessionHash = "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef";
    let price;
    let maxSupply = 100;

    beforeEach(async function () {
        [owner, treasury, contributor, buyer] = await ethers.getSigners();
        price = ethers.parseEther("0.01");

        const KineticDatasetLicenses = await ethers.getContractFactory("KineticDatasetLicenses");
        contract = await KineticDatasetLicenses.deploy(treasury.address);
        await contract.waitForDeployment();
    });

    describe("Deployment", function () {
        it("Should set the correct treasury address", async function () {
            expect(await contract.treasury()).to.equal(treasury.address);
        });

        it("Should set the correct owner", async function () {
            expect(await contract.owner()).to.equal(owner.address);
        });
    });

    describe("Dataset Creation", function () {
        it("Should create a dataset successfully", async function () {
            await expect(
                contract.createDataset(sessionHash, price, maxSupply, contributor.address)
            ).to.emit(contract, "ContributionMinted");

            const tokenId = await contract.getTokenIdByHash(sessionHash);
            const datasetInfo = await contract.getDatasetInfo(tokenId);

            expect(datasetInfo.creator).to.equal(contributor.address);
            expect(datasetInfo.price).to.equal(price);
            expect(datasetInfo.maxSupply).to.equal(maxSupply);
            expect(datasetInfo.currentSupply).to.equal(0);
            expect(datasetInfo.sessionHash).to.equal(sessionHash);
            expect(datasetInfo.exists).to.be.true;
        });

        it("Should not allow duplicate session hashes", async function () {
            await contract.createDataset(sessionHash, price, maxSupply, contributor.address);

            await expect(
                contract.createDataset(sessionHash, price, maxSupply, contributor.address)
            ).to.be.revertedWith("Dataset already exists");
        });

        it("Should only allow owner to create datasets", async function () {
            await expect(
                contract.connect(contributor).createDataset(sessionHash, price, maxSupply, contributor.address)
            ).to.be.revertedWith("Ownable: caller is not the owner");
        });
    });

    describe("License Purchasing", function () {
        let tokenId;

        beforeEach(async function () {
            await contract.createDataset(sessionHash, price, maxSupply, contributor.address);
            tokenId = await contract.getTokenIdByHash(sessionHash);
        });

        it("Should allow buying licenses", async function () {
            const amount = 5;
            const totalPrice = price * BigInt(amount);

            await expect(
                contract.connect(buyer).buyLicense(tokenId, amount, { value: totalPrice })
            ).to.emit(contract, "LicensePurchased");

            const balance = await contract.balanceOf(buyer.address, tokenId);
            expect(balance).to.equal(amount);

            const datasetInfo = await contract.getDatasetInfo(tokenId);
            expect(datasetInfo.currentSupply).to.equal(amount);
        });

        it("Should not allow buying more than max supply", async function () {
            const amount = maxSupply + 1;
            const totalPrice = price * BigInt(amount);

            await expect(
                contract.connect(buyer).buyLicense(tokenId, amount, { value: totalPrice })
            ).to.be.revertedWith("Exceeds maximum supply");
        });

        it("Should require sufficient payment", async function () {
            const amount = 5;
            const insufficientPrice = (price * BigInt(amount)) - BigInt(1);

            await expect(
                contract.connect(buyer).buyLicense(tokenId, amount, { value: insufficientPrice })
            ).to.be.revertedWith("Insufficient payment");
        });
    });

    describe("Creator Fund Withdrawal", function () {
        let tokenId;

        beforeEach(async function () {
            await contract.createDataset(sessionHash, price, maxSupply, contributor.address);
            tokenId = await contract.getTokenIdByHash(sessionHash);

            // Buy some licenses to generate creator funds
            const amount = 10;
            const totalPrice = price * BigInt(amount);
            await contract.connect(buyer).buyLicense(tokenId, amount, { value: totalPrice });
        });

        it("Should allow creator to withdraw funds", async function () {
            const initialBalance = await ethers.provider.getBalance(contributor.address);

            await expect(
                contract.connect(contributor).withdrawCreatorFunds(tokenId)
            ).to.emit(contract, "CreatorFundsWithdrawn");

            const finalBalance = await ethers.provider.getBalance(contributor.address);
            expect(finalBalance).to.be.gt(initialBalance);
        });

        it("Should not allow non-creator to withdraw funds", async function () {
            await expect(
                contract.connect(buyer).withdrawCreatorFunds(tokenId)
            ).to.be.revertedWith("Only creator can withdraw");
        });
    });

    describe("Query Functions", function () {
        let tokenId;

        beforeEach(async function () {
            await contract.createDataset(sessionHash, price, maxSupply, contributor.address);
            tokenId = await contract.getTokenIdByHash(sessionHash);
        });

        it("Should return correct contributor by hash", async function () {
            const contributorAddress = await contract.getContributorByHash(sessionHash);
            expect(contributorAddress).to.equal(contributor.address);
        });

        it("Should return correct token ID by hash", async function () {
            const returnedTokenId = await contract.getTokenIdByHash(sessionHash);
            expect(returnedTokenId).to.equal(tokenId);
        });

        it("Should check dataset existence", async function () {
            expect(await contract.datasetExists(tokenId)).to.be.true;
            expect(await contract.datasetExists(999)).to.be.false;
        });

        it("Should return correct supply information", async function () {
            expect(await contract.getCurrentSupply(tokenId)).to.equal(0);
            expect(await contract.getAvailableSupply(tokenId)).to.equal(maxSupply);

            // Buy some licenses
            const amount = 10;
            const totalPrice = price * BigInt(amount);
            await contract.connect(buyer).buyLicense(tokenId, amount, { value: totalPrice });

            expect(await contract.getCurrentSupply(tokenId)).to.equal(amount);
            expect(await contract.getAvailableSupply(tokenId)).to.equal(maxSupply - amount);
        });
    });
});