// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {AllowanceVault} from "../src/AllowanceVault.sol";

/// Stand-in for the QoreChain PQC precompiles (0x0a01 pqcVerify, 0x0a02
/// pqcKeyStatus). The real precompiles do not exist on a local test chain, so
/// the tests etch this mock at both addresses — the same pattern Workshop 2
/// uses. "Signing" here is keccak256(abi.encode(pubkey, message)); the mock
/// accepts exactly that and nothing else, so the tests check the vault's
/// logic (caps, nonces, replay, key state), not real ML-DSA-87 crypto.
contract MockPQC {
    bool public registered = true;
    bool public proven = true;
    bytes public storedPubkey;

    function setKeyStatus(bool r, bool p, bytes calldata k) external {
        registered = r;
        proven = p;
        storedPubkey = k;
    }

    function pqcVerify(bytes calldata pubkey, bytes calldata signature, bytes calldata message)
        external
        pure
        returns (bool)
    {
        return signature.length == 32
            && abi.decode(signature, (bytes32)) == keccak256(abi.encode(pubkey, message));
    }

    function pqcKeyStatus(address)
        external
        view
        returns (bool, uint8, bytes memory, bool)
    {
        return (registered, 87, storedPubkey, proven);
    }
}

contract AllowanceVaultTest is Test {
    address internal constant PQC_VERIFY = 0x0000000000000000000000000000000000000a01;
    address internal constant PQC_KEYS = 0x0000000000000000000000000000000000000a02;

    AllowanceVault internal vault;
    MockPQC internal mock;
    address internal guardian = makeAddr("guardian");
    address internal recipient = makeAddr("recipient");
    bytes internal pubkey;

    uint8 internal constant HOSTING = 1;
    uint8 internal constant TOOLS = 2;
    uint8 internal constant FOOD = 3;

    function setUp() public {
        mock = new MockPQC();
        bytes memory code = address(mock).code;
        vm.etch(PQC_VERIFY, code);
        vm.etch(PQC_KEYS, code);

        pubkey = new bytes(2592);
        for (uint256 i; i < 2592; i++) pubkey[i] = bytes1(uint8(i % 251));
        MockPQC(PQC_KEYS).setKeyStatus(true, true, pubkey);

        vault = new AllowanceVault{value: 10 ether}(guardian);
        // Seed categories with a valid guardian signature.
        _setCategory(HOSTING, 1 ether, 3 ether, true);
        _setCategory(TOOLS, 0.5 ether, 1 ether, true);
        // FOOD stays disallowed.
    }

    /// Test-side "signature": keccak256(abi.encode(pubkey, message)).
    function _sign(bytes memory message) internal view returns (bytes memory) {
        return abi.encode(keccak256(abi.encode(pubkey, message)));
    }

    function _setCategory(uint8 category, uint256 perTx, uint256 daily, bool allowed) internal {
        bytes memory msg_ = vault.ruleMessage(category, perTx, daily, allowed, vault.ruleNonce());
        vault.setCategory(category, perTx, daily, allowed, _sign(msg_));
    }

    function _withdraw(address to, uint256 amount, uint8 category) internal returns (bytes memory sig) {
        bytes memory msg_ = vault.withdrawalMessage(to, amount, category, vault.nonce());
        sig = _sign(msg_);
        vault.withdraw(payable(to), amount, category, sig);
    }

    function testDepositAndInitialState() public view {
        assertEq(address(vault).balance, 10 ether);
        assertEq(vault.guardian(), guardian);
        assertEq(vault.nonce(), 0);
        (bool allowed, uint256 perTx, uint256 daily) = vault.categories(HOSTING);
        assertTrue(allowed);
        assertEq(perTx, 1 ether);
        assertEq(daily, 3 ether);
    }

    function testWithdrawPaysAndIncrementsNonce() public {
        uint256 before = recipient.balance;
        _withdraw(recipient, 0.5 ether, HOSTING);
        assertEq(recipient.balance - before, 0.5 ether);
        assertEq(vault.nonce(), 1);
        assertEq(vault.spentPerDay(HOSTING, block.timestamp / 1 days), 0.5 ether);
    }

    function testWithdrawWrongSignatureReverts() public {
        bytes memory msg_ = vault.withdrawalMessage(recipient, 0.5 ether, HOSTING, vault.nonce());
        bytes memory bad = abi.encode(keccak256(abi.encode(bytes("other-key"), msg_)));
        vm.expectRevert(AllowanceVault.BadPqcSignature.selector);
        vault.withdraw(payable(recipient), 0.5 ether, HOSTING, bad);
    }

    function testWithdrawReplayReverts() public {
        bytes memory sig = _withdraw(recipient, 0.5 ether, HOSTING);
        // Same signature again: the nonce moved, so the message no longer matches.
        vm.expectRevert(AllowanceVault.BadPqcSignature.selector);
        vault.withdraw(payable(recipient), 0.5 ether, HOSTING, sig);
    }

    function testWithdrawOverPerTxCapReverts() public {
        bytes memory msg_ = vault.withdrawalMessage(recipient, 1.5 ether, HOSTING, vault.nonce());
        vm.expectRevert(AllowanceVault.OverPerTxCap.selector);
        vault.withdraw(payable(recipient), 1.5 ether, HOSTING, _sign(msg_));
    }

    function testWithdrawOverDailyCapReverts() public {
        _withdraw(recipient, 1 ether, HOSTING);
        _withdraw(recipient, 1 ether, HOSTING);
        _withdraw(recipient, 1 ether, HOSTING);
        // 3 QOR spent today; the next 0.1 QOR breaks the daily cap.
        bytes memory msg_ = vault.withdrawalMessage(recipient, 0.1 ether, HOSTING, vault.nonce());
        vm.expectRevert(AllowanceVault.OverDailyCap.selector);
        vault.withdraw(payable(recipient), 0.1 ether, HOSTING, _sign(msg_));
    }

    function testDailyCapResetsNextDay() public {
        _withdraw(recipient, 1 ether, HOSTING);
        _withdraw(recipient, 1 ether, HOSTING);
        _withdraw(recipient, 1 ether, HOSTING);
        vm.warp(block.timestamp + 1 days);
        _withdraw(recipient, 1 ether, HOSTING);
        assertEq(vault.spentPerDay(HOSTING, block.timestamp / 1 days), 1 ether);
    }

    function testWithdrawDisallowedCategoryReverts() public {
        bytes memory msg_ = vault.withdrawalMessage(recipient, 0.1 ether, FOOD, vault.nonce());
        vm.expectRevert(AllowanceVault.CategoryNotAllowed.selector);
        vault.withdraw(payable(recipient), 0.1 ether, FOOD, _sign(msg_));
    }

    function testSetCategoryWithValidSignature() public {
        _setCategory(FOOD, 0.2 ether, 0.5 ether, true);
        (bool allowed, uint256 perTx, uint256 daily) = vault.categories(FOOD);
        assertTrue(allowed);
        assertEq(perTx, 0.2 ether);
        assertEq(daily, 0.5 ether);
        _withdraw(recipient, 0.2 ether, FOOD);
    }

    function testSetCategoryWrongSignatureReverts() public {
        bytes memory msg_ = vault.ruleMessage(FOOD, 0.2 ether, 0.5 ether, true, vault.ruleNonce());
        bytes memory bad = abi.encode(keccak256(abi.encode(bytes("other-key"), msg_)));
        vm.expectRevert(AllowanceVault.BadPqcSignature.selector);
        vault.setCategory(FOOD, 0.2 ether, 0.5 ether, true, bad);
    }

    function testWithdrawUnprovenKeyReverts() public {
        MockPQC(PQC_KEYS).setKeyStatus(true, false, pubkey);
        bytes memory msg_ = vault.withdrawalMessage(recipient, 0.1 ether, HOSTING, vault.nonce());
        vm.expectRevert(AllowanceVault.GuardianKeyNotProven.selector);
        vault.withdraw(payable(recipient), 0.1 ether, HOSTING, _sign(msg_));
    }

    function testWithdrawUnregisteredKeyReverts() public {
        MockPQC(PQC_KEYS).setKeyStatus(false, false, pubkey);
        bytes memory msg_ = vault.withdrawalMessage(recipient, 0.1 ether, HOSTING, vault.nonce());
        vm.expectRevert(AllowanceVault.GuardianKeyNotRegistered.selector);
        vault.withdraw(payable(recipient), 0.1 ether, HOSTING, _sign(msg_));
    }
}
