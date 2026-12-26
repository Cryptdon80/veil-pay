# VeilPay proof pack

Track: Zama Confidential Onchain Finance, BNB Privacy Hackathon, submissions close 15 Jan 2027, 23:59 UTC.

## Mechanism
The Veil Verdict. Invoice amount and paid total are euint64 handles in VeilPayInvoice.sol. The contract computes paid in full with FHE.ge, amount band with FHE.select over encrypted thresholds, and paid on time from the public due and paid timestamps. Only paidInFull and bandIndex are made publicly decryptable. revealVerdict accepts clear values only through FHE.checkSignatures over the stored handles, once.

## Official Zama BSC testnet addresses, verified 26 Dec 2026
Sources: Zama blog 15 Dec 2026 linking BSC testnet contracts, Zama docs chains and RPC page for protocol addresses and relayer.
- Chain 97, BNB Smart Chain Testnet
- Relayer https://relayer.testnet.zama.org, shared testnet relayer, no API key
- ACL 0x9Adac873Ae2f737AF011f0778305Cff0B220ac36
- FHEVMExecutor 0x24f6bBCd97E2FE90E43cb9C32B89A9828d8Ece08
- InputVerifier 0xDd378841F0125656b97818d9d371e1027Df4c424
- KMSVerifier 0x1F7CAD0c05fDED5F988683AdfDB4F242b310cdcB
- ProtocolConfig 0xC320dd3d4e15D8E4c20dff42fE09Aa936A88b3ED
- Confidential token registry 0x84c5B9669b1BA109D31096c64AFEF1473Ac4Db43
- cUSDCMock ERC-7984 0xbD875FBC6048461f703691793049Da082CeF9e78
- USDCMock 0xf468c93b4f9c5fc72698d0674b7c5c61ced124dc
- Free tBNB faucet https://www.bnbchain.org/en/testnet-faucet
- Explorer https://testnet.bscscan.com

## Roadmap to testnet proof
1. Owner funds a throwaway testnet wallet from the free faucet and signs the deploy. Key stays in secure local env, never in chat.
2. Deploy VeilPayInvoice with scripts/deploy-bsc-testnet.mjs, record contract address and deploy hash here.
3. Commit seeded invoice, pay with cUSDCMock, computeVerdict, publicDecrypt through the relayer, revealVerdict with KMS proof.
4. Grant auditor, decrypt inside window, revoke, record denied decrypt. Publish every hash and explorer link in this file and the app proof pack.

## Privacy properties
Exact amounts stay encrypted. Public learns issuer, payer, due date, verdict and band. Lender learns verdict, band and streak. Auditor access is bounded by grant window, expiry and revoke log. Tampered Packet Passport fails verification. Union check prices combined doors before sending.
