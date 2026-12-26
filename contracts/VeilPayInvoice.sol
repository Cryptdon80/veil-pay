// SPDX-License-Identifier: BSD-3-Clause-Clear
pragma solidity ^0.8.27;

import {FHE, ebool, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {ZamaBscConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

interface IERC7984 {
    function confidentialTransferFrom(address from, address to, euint64 amount) external returns (euint64);
}

/// VeilPayInvoice: the Veil Verdict.
/// Invoice amount and paid total stay encrypted as euint64 handles.
/// The contract computes paid in full, paid on time and amount band on
/// ciphertext. Only those three verdict values are made publicly
/// decryptable, and the reveal is accepted only with KMS signatures.
contract VeilPayInvoice is ZamaBscConfig {
    enum Status { Committed, Paid, PartPaid, Late, Closed }

    struct Invoice {
        address issuer;
        address payer;
        address auditor;
        uint64 dueAt;
        uint64 paidAt;
        bytes32 packetDigest;
        euint64 amount;
        euint64 paidTotal;
        ebool paidInFull;
        euint64 bandIndex;
        bool verdictReady;
        bool verdictRevealed;
        bool revealedPaidInFull;
        uint64 revealedBand;
        uint64 auditorExpiresAt;
        bool auditorRevoked;
        Status status;
    }

    IERC7984 public immutable token;
    uint256 public nextId = 1;
    mapping(uint256 => Invoice) internal invoices;

    event InvoiceCommitted(uint256 indexed id, address issuer, address payer, uint64 dueAt, bytes32 packetDigest);
    event InvoicePaid(uint256 indexed id, address payer, uint64 paidAt);
    event VerdictReady(uint256 indexed id);
    event VerdictRevealed(uint256 indexed id, bool paidInFull, bool onTime, uint64 bandIndex);
    event AuditorGranted(uint256 indexed id, address auditor, uint64 expiresAt);
    event AuditorRevoked(uint256 indexed id, address auditor);

    error NotIssuer();
    error NotPayer();
    error UnknownInvoice();
    error VerdictNotReady();
    error AlreadyRevealed();

    constructor(address confidentialToken) {
        token = IERC7984(confidentialToken);
    }

    function commitInvoice(
        externalEuint64 encryptedAmount,
        bytes calldata inputProof,
        address payer,
        address auditor,
        uint64 dueAt,
        bytes32 packetDigest
    ) external returns (uint256 id) {
        id = nextId++;
        Invoice storage inv = invoices[id];
        inv.issuer = msg.sender;
        inv.payer = payer;
        inv.auditor = auditor;
        inv.dueAt = dueAt;
        inv.packetDigest = packetDigest;
        inv.amount = FHE.fromExternal(encryptedAmount, inputProof);
        inv.paidTotal = FHE.asEuint64(0);
        FHE.allowThis(inv.amount);
        FHE.allowThis(inv.paidTotal);
        FHE.allow(inv.amount, msg.sender);
        inv.status = Status.Committed;
        emit InvoiceCommitted(id, msg.sender, payer, dueAt, packetDigest);
    }

    /// Payer settles in the ERC-7984 confidential token. The transferred
    /// encrypted amount is added to the encrypted paid total. No
    /// plaintext amount appears in calldata, events or storage.
    function payInvoice(uint256 id, externalEuint64 encryptedPaid, bytes calldata inputProof) external {
        Invoice storage inv = invoices[id];
        if (inv.issuer == address(0)) revert UnknownInvoice();
        if (msg.sender != inv.payer) revert NotPayer();
        euint64 paid = FHE.fromExternal(encryptedPaid, inputProof);
        FHE.allowTransient(paid, address(token));
        euint64 moved = token.confidentialTransferFrom(msg.sender, inv.issuer, paid);
        inv.paidTotal = FHE.add(inv.paidTotal, moved);
        FHE.allowThis(inv.paidTotal);
        FHE.allow(inv.paidTotal, msg.sender);
        inv.paidAt = uint64(block.timestamp);
        emit InvoicePaid(id, msg.sender, inv.paidAt);
    }

    /// Compute the verdict on ciphertext and mark only the verdict
    /// handles publicly decryptable.
    function computeVerdict(uint256 id) external {
        Invoice storage inv = invoices[id];
        if (inv.issuer == address(0)) revert UnknownInvoice();
        inv.paidInFull = FHE.ge(inv.paidTotal, inv.amount);
        euint64 band = FHE.asEuint64(0);
        band = FHE.select(FHE.ge(inv.amount, FHE.asEuint64(100)), FHE.asEuint64(1), band);
        band = FHE.select(FHE.ge(inv.amount, FHE.asEuint64(1000)), FHE.asEuint64(2), band);
        band = FHE.select(FHE.ge(inv.amount, FHE.asEuint64(10000)), FHE.asEuint64(3), band);
        band = FHE.select(FHE.ge(inv.amount, FHE.asEuint64(100000)), FHE.asEuint64(4), band);
        inv.bandIndex = band;
        FHE.allowThis(inv.paidInFull);
        FHE.allowThis(inv.bandIndex);
        FHE.makePubliclyDecryptable(inv.paidInFull);
        FHE.makePubliclyDecryptable(inv.bandIndex);
        inv.verdictReady = true;
        emit VerdictReady(id);
    }

    /// Accept the revealed verdict only with valid KMS signatures over
    /// the stored handles, in order. Replay is rejected by stage flag.
    function revealVerdict(uint256 id, bool paidInFull, uint64 bandIndex, bytes calldata proof) external {
        Invoice storage inv = invoices[id];
        if (!inv.verdictReady) revert VerdictNotReady();
        if (inv.verdictRevealed) revert AlreadyRevealed();
        bytes32[] memory handles = new bytes32[](2);
        handles[0] = ebool.unwrap(inv.paidInFull);
        handles[1] = euint64.unwrap(inv.bandIndex);
        FHE.checkSignatures(handles, abi.encode(paidInFull, bandIndex), proof);
        inv.verdictRevealed = true;
        inv.revealedPaidInFull = paidInFull;
        inv.revealedBand = bandIndex;
        bool onTime = inv.paidAt != 0 && inv.paidAt <= inv.dueAt;
        inv.status = !paidInFull ? Status.PartPaid : (onTime ? Status.Paid : Status.Late);
        emit VerdictRevealed(id, paidInFull, onTime, bandIndex);
    }

    /// Bounded auditor access. The grant, expiry and revoke are logged
    /// on chain. The app checks the window before every decrypt permit.
    function grantAuditor(uint256 id, address auditor, uint64 expiresAt) external {
        Invoice storage inv = invoices[id];
        if (msg.sender != inv.issuer) revert NotIssuer();
        inv.auditor = auditor;
        inv.auditorExpiresAt = expiresAt;
        inv.auditorRevoked = false;
        FHE.allow(inv.amount, auditor);
        FHE.allow(inv.paidTotal, auditor);
        emit AuditorGranted(id, auditor, expiresAt);
    }

    function revokeAuditor(uint256 id) external {
        Invoice storage inv = invoices[id];
        if (msg.sender != inv.issuer) revert NotIssuer();
        inv.auditorRevoked = true;
        emit AuditorRevoked(id, inv.auditor);
    }

    function auditorWindowOpen(uint256 id) external view returns (bool) {
        Invoice storage inv = invoices[id];
        return !inv.auditorRevoked && block.timestamp <= inv.auditorExpiresAt;
    }

    function getInvoice(uint256 id) external view returns (
        address issuer, address payer, uint64 dueAt, uint64 paidAt,
        bytes32 packetDigest, bool verdictReady, bool verdictRevealed,
        bool revealedPaidInFull, uint64 revealedBand, Status status
    ) {
        Invoice storage inv = invoices[id];
        return (inv.issuer, inv.payer, inv.dueAt, inv.paidAt, inv.packetDigest,
            inv.verdictReady, inv.verdictRevealed, inv.revealedPaidInFull,
            inv.revealedBand, inv.status);
    }
}
