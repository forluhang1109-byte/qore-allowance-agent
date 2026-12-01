// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// QoreChain post-quantum precompiles (live on the qorechain-diana testnet).
interface IQorePQC {
    /// ML-DSA-87 (FIPS 204) verification: 2592-byte key, 4627-byte signature.
    function pqcVerify(bytes calldata pubkey, bytes calldata signature, bytes calldata message)
        external view returns (bool valid);

    /// The ML-DSA-87 key an account registered on chain.
    function pqcKeyStatus(address account)
        external view returns (bool registered, uint8 algorithmId, bytes memory pubkey, bool possessionProven);
}

/// @title AllowanceVault
/// @notice A post-quantum allowance vault. The reserve lives here and moves
/// only with the guardian's ML-DSA-87 signature, verified on chain by the
/// pqcVerify precompile. A stolen secp256k1 key alone cannot move anything,
/// and it cannot loosen the rules either: changing a category cap also needs
/// the guardian's post-quantum signature.
///
/// Spending is capped per category (e.g. hosting, tools, food): a per-payment
/// cap and a per-day cap, both enforced on chain. The guardian is the only
/// account that can change the caps, and only with a fresh post-quantum
/// signature each time, so a compromised classical key can neither pay nor
/// re-write the leash.
///
/// Anyone may submit a withdrawal or a rule change (a relayer, a bot, the
/// guardian): what authorises it is the ML-DSA-87 signature, not who sends it.
contract AllowanceVault {
    IQorePQC internal constant PQC_VERIFY = IQorePQC(0x0000000000000000000000000000000000000a01);
    IQorePQC internal constant PQC_KEYS = IQorePQC(0x0000000000000000000000000000000000000a02);

    /// The QoreChain account whose registered ML-DSA-87 key authorises
    /// withdrawals and rule changes.
    address public immutable guardian;
    /// Increases with every withdrawal, so a signature works once.
    uint256 public nonce;
    /// Increases with every rule change, so a rule signature works once.
    uint256 public ruleNonce;

    struct Category {
        bool allowed;
        uint256 perTxCap; // wei (QOR)
        uint256 dailyCap; // wei (QOR) per UTC day
    }

    mapping(uint8 => Category) public categories;
    /// category => UTC day (block.timestamp / 1 days) => wei spent that day.
    mapping(uint8 => mapping(uint256 => uint256)) public spentPerDay;

    event Deposited(address indexed from, uint256 amount);
    event Withdrawn(address indexed to, uint256 amount, uint8 indexed category, uint256 nonce);
    event CategorySet(uint8 indexed category, uint256 perTxCap, uint256 dailyCap, bool allowed, uint256 ruleNonce);

    error GuardianKeyNotRegistered();
    error GuardianKeyNotProven();
    error BadPqcSignature();
    error TransferFailed();
    error CategoryNotAllowed();
    error OverPerTxCap();
    error OverDailyCap();

    constructor(address guardian_) payable {
        guardian = guardian_;
        if (msg.value > 0) emit Deposited(msg.sender, msg.value);
    }

    receive() external payable {
        emit Deposited(msg.sender, msg.value);
    }

    /// The exact bytes the guardian signs for a withdrawal.
    function withdrawalMessage(address to, uint256 amount, uint8 category, uint256 nonce_)
        public view returns (bytes memory)
    {
        return abi.encodePacked(
            "QoreAllowance:withdraw:v1", block.chainid, address(this), to, amount, category, nonce_
        );
    }

    /// The exact bytes the guardian signs for a rule change.
    function ruleMessage(uint8 category, uint256 perTxCap, uint256 dailyCap, bool allowed, uint256 ruleNonce_)
        public view returns (bytes memory)
    {
        return abi.encodePacked(
            "QoreAllowance:rule:v1", block.chainid, address(this), category, perTxCap, dailyCap, allowed, ruleNonce_
        );
    }

    /// The guardian's registered ML-DSA-87 key, read from the chain's own
    /// key registry on every call, so a key the guardian rotates on chain is
    /// picked up automatically. The key is 2,592 bytes, so it is not stored here.
    function _guardianPubkey() internal view returns (bytes memory) {
        (bool registered,, bytes memory pubkey, bool proven) = PQC_KEYS.pqcKeyStatus(guardian);
        if (!registered || pubkey.length == 0) revert GuardianKeyNotRegistered();
        if (!proven) revert GuardianKeyNotProven();
        return pubkey;
    }

    /// Change one category's caps. Only a fresh ML-DSA-87 signature from the
    /// guardian authorises it; a classical key alone cannot loosen the leash.
    function setCategory(uint8 category, uint256 perTxCap, uint256 dailyCap, bool allowed, bytes calldata sig)
        external
    {
        bytes memory pubkey = _guardianPubkey();
        if (
            !PQC_VERIFY.pqcVerify(
                pubkey, sig, ruleMessage(category, perTxCap, dailyCap, allowed, ruleNonce)
            )
        ) revert BadPqcSignature();
        ruleNonce += 1;
        categories[category] = Category(allowed, perTxCap, dailyCap);
        emit CategorySet(category, perTxCap, dailyCap, allowed, ruleNonce - 1);
    }

    /// Pay `amount` to `to` from the vault, within the category's caps.
    function withdraw(address payable to, uint256 amount, uint8 category, bytes calldata sig) external {
        Category memory c = categories[category];
        if (!c.allowed) revert CategoryNotAllowed();
        if (amount > c.perTxCap) revert OverPerTxCap();
        uint256 day = block.timestamp / 1 days;
        if (spentPerDay[category][day] + amount > c.dailyCap) revert OverDailyCap();

        bytes memory pubkey = _guardianPubkey();
        uint256 n = nonce;
        if (!PQC_VERIFY.pqcVerify(pubkey, sig, withdrawalMessage(to, amount, category, n))) {
            revert BadPqcSignature();
        }

        nonce = n + 1;
        spentPerDay[category][day] += amount;
        emit Withdrawn(to, amount, category, n);
        (bool ok,) = to.call{value: amount}("");
        if (!ok) revert TransferFailed();
    }
}
