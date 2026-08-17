// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract TradingRecord {
    struct TradeData {
        uint256 totalBalance;
        string tradeType;
        string assetName;
        uint256 tradeTime;
        int256 pnl;
    }

    struct NFTData {
        uint256 totalBalance;
        string nftName;
        uint256 tradeTime;
        uint256 amount;
    }

    mapping(address => TradeData[]) private userTrades;
    mapping(address => NFTData[]) private userNFTs;

    event TradeAdded(address indexed user, uint256 totalBalance, string tradeType, string assetName, uint256 tradeTime, int256 pnl);
    event NFTAdded(address indexed user, uint256 totalBalance, string nftName, uint256 tradeTime, uint256 amount);

    function addTradeRecord(
        uint256 _totalBalance,
        string memory _tradeType,
        string memory _assetName,
        int256 _pnl
    ) external {
        TradeData memory newTrade = TradeData({
            totalBalance: _totalBalance,
            tradeType: _tradeType,
            assetName: _assetName,
            tradeTime: block.timestamp,
            pnl: _pnl
        });

        userTrades[msg.sender].push(newTrade);

        emit TradeAdded(msg.sender, _totalBalance, _tradeType, _assetName, block.timestamp, _pnl);
    }

    function addNFTRecord(
        uint256 _totalBalance,
        string memory _nftName,
        uint256 _amount
    ) external {
        NFTData memory newNFT = NFTData({
            totalBalance: _totalBalance,
            nftName: _nftName,
            tradeTime: block.timestamp,
            amount: _amount
        });

        userNFTs[msg.sender].push(newNFT);

        emit NFTAdded(msg.sender, _totalBalance, _nftName, block.timestamp, _amount);
    }

    function getUserTrades(address user) external view returns (TradeData[] memory) {
        return userTrades[user];
    }

    function getUserNFTs(address user) external view returns (NFTData[] memory) {
        return userNFTs[user];
    }
}
