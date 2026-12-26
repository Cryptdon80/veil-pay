require("@fhevm/hardhat-plugin-v3");
module.exports = {
  solidity: { version: "0.8.27", settings: { optimizer: { enabled: true, runs: 800 }, viaIR: true, evmVersion: "cancun" } },
  networks: {
    bscTestnet: {
      url: process.env.BSC_TESTNET_RPC || "https://data-seed-prebsc-1-s1.binance.org:8545",
      chainId: 97,
      accounts: process.env.BSC_TESTNET_PRIVATE_KEY ? [process.env.BSC_TESTNET_PRIVATE_KEY] : [],
    },
  },
};
