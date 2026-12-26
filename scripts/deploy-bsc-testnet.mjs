// Deploy VeilPayInvoice to BNB Smart Chain testnet chain 97.
// Owner step: fund a throwaway testnet wallet from the free faucet
// https://www.bnbchain.org/en/testnet-faucet then set BSC_TESTNET_PRIVATE_KEY
// in secure local env only. Never paste a seed phrase or key in chat.
// Run: npm i -D hardhat @fhevm/solidity @fhevm/hardhat-plugin-v3
//      npx hardhat run scripts/deploy-bsc-testnet.mjs --network bscTestnet
import hre from "hardhat";
const CUSDCMOCK = "0xbD875FBC6048461f703691793049Da082CeF9e78"; // official Zama BSC testnet ERC-7984
async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployer", deployer.address, "chain", (await hre.ethers.provider.getNetwork()).chainId.toString());
  const factory = await hre.ethers.getContractFactory("VeilPayInvoice");
  const contract = await factory.deploy(CUSDCMOCK);
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  console.log("VeilPayInvoice", address);
  console.log("Explorer https://testnet.bscscan.com/address/" + address);
  console.log("Next: commit seeded invoice, pay cUSDCMock, computeVerdict, publicDecrypt via relayer https://relayer.testnet.zama.org, revealVerdict with KMS proof. Save every hash into PROOF.md.");
}
main().catch((e) => { console.error(e); process.exit(1); });
