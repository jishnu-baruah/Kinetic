// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

/**
 * @title KineticDatasetLicenses
 * @dev ERC-1155 contract for managing dataset licensing and contributor attribution
 * Implements requirements 4.1, 4.2, 4.3, 4.4, 4.5
 */
contract KineticDatasetLicenses is ERC1155, Ownable, ReentrancyGuard {
    using Strings for uint256;

    // Dataset information structure
    struct DatasetInfo {
        address creator;
        uint256 price;
        uint256 maxSupply;
        uint256 currentSupply;
        string sessionHash;
        bool exists;
    }

    // Mapping from token ID to dataset information
    mapping(uint256 => DatasetInfo) public datasets;
    
    // Mapping from session hash to token ID for quick lookups
    mapping(string => uint256) public hashToTokenId;
    
    // Mapping from token ID to contributor wallet for attribution
    mapping(uint256 => address) public tokenToContributor;
    
    // Platform fee percentage (20% = 2000 basis points)
    uint256 public constant PLATFORM_FEE_BPS = 2000;
    uint256 public constant BASIS_POINTS = 10000;
    
    // Platform treasury address
    address public treasury;
    
    // Accumulated creator funds per token ID
    mapping(uint256 => uint256) public creatorFunds;

    // Events
    event ContributionMinted(
        uint256 indexed tokenId,
        address indexed contributor,
        string sessionHash,
        uint256 price,
        uint256 maxSupply
    );
    
    event LicensePurchased(
        uint256 indexed tokenId,
        address indexed buyer,
        uint256 amount,
        uint256 totalPrice
    );
    
    event CreatorFundsWithdrawn(
        uint256 indexed tokenId,
        address indexed creator,
        uint256 amount
    );

    constructor(address _treasury) ERC1155("") {
        treasury = _treasury;
    }

    /**
     * @dev Create a new dataset token (Requirement 4.1)
     * @param sessionHash The SHA-256 hash of the session data
     * @param price Price per license token in wei
     * @param maxSupply Maximum number of licenses that can be sold
     * @param creator Address of the data contributor
     */
    function createDataset(
        string memory sessionHash,
        uint256 price,
        uint256 maxSupply,
        address creator
    ) external onlyOwner returns (uint256) {
        require(bytes(sessionHash).length > 0, "Session hash cannot be empty");
        require(price > 0, "Price must be greater than 0");
        require(maxSupply > 0, "Max supply must be greater than 0");
        require(creator != address(0), "Creator cannot be zero address");
        
        // Generate token ID from session hash (Requirement 4.2)
        uint256 tokenId = uint256(keccak256(abi.encodePacked(sessionHash)));
        
        require(!datasets[tokenId].exists, "Dataset already exists");
        require(hashToTokenId[sessionHash] == 0, "Hash already registered");
        
        // Store dataset information
        datasets[tokenId] = DatasetInfo({
            creator: creator,
            price: price,
            maxSupply: maxSupply,
            currentSupply: 0,
            sessionHash: sessionHash,
            exists: true
        });
        
        // Map hash to token ID and token to contributor (Requirement 4.4)
        hashToTokenId[sessionHash] = tokenId;
        tokenToContributor[tokenId] = creator;
        
        // Emit contribution event (Requirement 4.3)
        emit ContributionMinted(tokenId, creator, sessionHash, price, maxSupply);
        
        return tokenId;
    }

    /**
     * @dev Purchase license tokens for a dataset
     * @param tokenId The dataset token ID
     * @param amount Number of licenses to purchase
     */
    function buyLicense(uint256 tokenId, uint256 amount) 
        external 
        payable 
        nonReentrant 
    {
        DatasetInfo storage dataset = datasets[tokenId];
        require(dataset.exists, "Dataset does not exist");
        require(amount > 0, "Amount must be greater than 0");
        require(
            dataset.currentSupply + amount <= dataset.maxSupply,
            "Exceeds maximum supply"
        );
        
        uint256 totalPrice = dataset.price * amount;
        require(msg.value >= totalPrice, "Insufficient payment");
        
        // Update supply
        dataset.currentSupply += amount;
        
        // Mint license tokens to buyer
        _mint(msg.sender, tokenId, amount, "");
        
        // Calculate platform fee and creator share
        uint256 platformFee = (totalPrice * PLATFORM_FEE_BPS) / BASIS_POINTS;
        uint256 creatorShare = totalPrice - platformFee;
        
        // Accumulate creator funds
        creatorFunds[tokenId] += creatorShare;
        
        // Transfer platform fee to treasury
        if (platformFee > 0) {
            payable(treasury).transfer(platformFee);
        }
        
        // Refund excess payment
        if (msg.value > totalPrice) {
            payable(msg.sender).transfer(msg.value - totalPrice);
        }
        
        emit LicensePurchased(tokenId, msg.sender, amount, totalPrice);
    }

    /**
     * @dev Allow creators to withdraw their accumulated funds
     * @param tokenId The dataset token ID
     */
    function withdrawCreatorFunds(uint256 tokenId) external nonReentrant {
        DatasetInfo storage dataset = datasets[tokenId];
        require(dataset.exists, "Dataset does not exist");
        require(msg.sender == dataset.creator, "Only creator can withdraw");
        
        uint256 amount = creatorFunds[tokenId];
        require(amount > 0, "No funds to withdraw");
        
        creatorFunds[tokenId] = 0;
        payable(msg.sender).transfer(amount);
        
        emit CreatorFundsWithdrawn(tokenId, msg.sender, amount);
    }

    /**
     * @dev Get dataset information (Requirement 4.4)
     * @param tokenId The dataset token ID
     * @return DatasetInfo struct containing all dataset details
     */
    function getDatasetInfo(uint256 tokenId) 
        external 
        view 
        returns (DatasetInfo memory) 
    {
        require(datasets[tokenId].exists, "Dataset does not exist");
        return datasets[tokenId];
    }

    /**
     * @dev Get contributor wallet address for a session hash (Requirement 4.4)
     * @param sessionHash The SHA-256 hash of the session data
     * @return contributor The wallet address of the data contributor
     */
    function getContributorByHash(string memory sessionHash) 
        external 
        view 
        returns (address contributor) 
    {
        uint256 tokenId = hashToTokenId[sessionHash];
        require(tokenId != 0, "Session hash not found");
        return tokenToContributor[tokenId];
    }

    /**
     * @dev Get token ID from session hash
     * @param sessionHash The SHA-256 hash of the session data
     * @return tokenId The corresponding token ID
     */
    function getTokenIdByHash(string memory sessionHash) 
        external 
        view 
        returns (uint256 tokenId) 
    {
        tokenId = hashToTokenId[sessionHash];
        require(tokenId != 0, "Session hash not found");
        return tokenId;
    }

    /**
     * @dev Override URI function to provide metadata (Requirement 4.5)
     * @param tokenId The token ID
     * @return The metadata URI for the token
     */
    function uri(uint256 tokenId) 
        public 
        view 
        override 
        returns (string memory) 
    {
        require(datasets[tokenId].exists, "Dataset does not exist");
        
        // Return a base URI that can be used to fetch metadata
        // In practice, this would point to an API endpoint that returns JSON metadata
        return string(abi.encodePacked(
            "https://api.kinetic.depin/metadata/",
            tokenId.toString()
        ));
    }

    /**
     * @dev Update treasury address (only owner)
     * @param newTreasury New treasury address
     */
    function updateTreasury(address newTreasury) external onlyOwner {
        require(newTreasury != address(0), "Treasury cannot be zero address");
        treasury = newTreasury;
    }

    /**
     * @dev Emergency withdrawal function (only owner)
     */
    function emergencyWithdraw() external onlyOwner {
        payable(owner()).transfer(address(this).balance);
    }

    /**
     * @dev Check if a dataset exists
     * @param tokenId The token ID to check
     * @return exists Whether the dataset exists
     */
    function datasetExists(uint256 tokenId) external view returns (bool exists) {
        return datasets[tokenId].exists;
    }

    /**
     * @dev Get the current supply of a dataset
     * @param tokenId The token ID
     * @return currentSupply The current number of licenses sold
     */
    function getCurrentSupply(uint256 tokenId) external view returns (uint256 currentSupply) {
        require(datasets[tokenId].exists, "Dataset does not exist");
        return datasets[tokenId].currentSupply;
    }

    /**
     * @dev Get available supply for a dataset
     * @param tokenId The token ID
     * @return availableSupply The number of licenses still available for purchase
     */
    function getAvailableSupply(uint256 tokenId) external view returns (uint256 availableSupply) {
        require(datasets[tokenId].exists, "Dataset does not exist");
        DatasetInfo storage dataset = datasets[tokenId];
        return dataset.maxSupply - dataset.currentSupply;
    }
}