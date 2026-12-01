// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {AllowanceVault} from "../src/AllowanceVault.sol";
import {MockPQC} from "./MockPQC.sol";

/// Edge cases for AllowanceVault: cap boundaries (exact cap, one wei over),
/// zero-amount and over-balance withdrawals, replay and key-state failures,
/// message binding (chain id, vault address, nonce), per-day/per-category
/// accounting, and fuzz round-trips. Same MockPQC stand-in as
/// AllowanceVault.t.sol.
contract AllowanceVaultEdgeTest is Test {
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

    // --- Cap boundaries ---

    function testWithdrawExactlyAtPerTxCap() public {
        _withdraw(recipient, 1 ether, HOSTING);
        assertEq(recipient.balance, 1 ether);
    }

    function testWithdrawExactlyAtDailyCap() public {
        _withdraw(recipient, 1 ether, HOSTING);
        _withdraw(recipient, 1 ether, HOSTING);
        _withdraw(recipient, 1 ether, HOSTING);
        assertEq(vault.spentPerDay(HOSTING, block.timestamp / 1 days), 3 ether);
        assertEq(address(vault).balance, 7 ether);
    }

    function testWithdrawOneWeiOverPerTxCap() public {
        bytes memory msg_ = vault.withdrawalMessage(recipient, 1 ether + 1, HOSTING, vault.nonce());
        vm.expectRevert(AllowanceVault.OverPerTxCap.selector);
        vault.withdraw(payable(recipient), 1 ether + 1, HOSTING, _sign(msg_));
    }

    function testWithdrawOneWeiOverDailyCap() public {
        _withdraw(recipient, 1 ether, HOSTING);
        _withdraw(recipient, 1 ether, HOSTING);
        _withdraw(recipient, 1 ether, HOSTING);
        bytes memory msg_ = vault.withdrawalMessage(recipient, 1, HOSTING, vault.nonce());
        vm.expectRevert(AllowanceVault.OverDailyCap.selector);
        vault.withdraw(payable(recipient), 1, HOSTING, _sign(msg_));
    }

    // --- Zero and over-balance amounts ---

    /// The vault has no zero-amount guard: a 0 QOR withdrawal is a no-op
    /// that still consumes a nonce. Documented here so the behaviour is
    /// explicit, not accidental.
    function testWithdrawZeroAmount() public {
        uint256 before = recipient.balance;
        _withdraw(recipient, 0, HOSTING);
        assertEq(recipient.balance, before);
        assertEq(address(vault).balance, 10 ether);
        assertEq(vault.nonce(), 1);
        assertEq(vault.spentPerDay(HOSTING, block.timestamp / 1 days), 0);
    }

    function testWithdrawMoreThanVaultBalanceReverts() public {
        _setCategory(HOSTING, 100 ether, 100 ether, true);
        bytes memory msg_ = vault.withdrawalMessage(recipient, 11 ether, HOSTING, vault.nonce());
        vm.expectRevert(AllowanceVault.TransferFailed.selector);
        vault.withdraw(payable(recipient), 11 ether, HOSTING, _sign(msg_));
    }

    function testWithdrawToRejectingContractReverts() public {
        RevertingReceiver bad = new RevertingReceiver();
        bytes memory msg_ = vault.withdrawalMessage(address(bad), 0.5 ether, HOSTING, vault.nonce());
        vm.expectRevert(AllowanceVault.TransferFailed.selector);
        vault.withdraw(payable(address(bad)), 0.5 ether, HOSTING, _sign(msg_));
    }

    function testDepositViaReceive() public {
        vm.deal(address(this), 100 ether);
        (bool ok,) = address(vault).call{value: 1 ether}("");
        assertTrue(ok);
        assertEq(address(vault).balance, 11 ether);
    }

    // --- Replay and signature failures ---

    function testSetCategoryReplayReverts() public {
        bytes memory msg_ = vault.ruleMessage(FOOD, 0.2 ether, 0.5 ether, true, vault.ruleNonce());
        bytes memory sig = _sign(msg_);
        vault.setCategory(FOOD, 0.2 ether, 0.5 ether, true, sig);
        // Same signature again: the ruleNonce moved, so the message no longer matches.
        vm.expectRevert(AllowanceVault.BadPqcSignature.selector);
        vault.setCategory(FOOD, 0.2 ether, 0.5 ether, true, sig);
    }

    function testSetCategoryEmptySignatureReverts() public {
        vm.expectRevert(AllowanceVault.BadPqcSignature.selector);
        vault.setCategory(FOOD, 0.2 ether, 0.5 ether, true, "");
    }

    function testWithdrawEmptySignatureReverts() public {
        vm.expectRevert(AllowanceVault.BadPqcSignature.selector);
        vault.withdraw(payable(recipient), 0.5 ether, HOSTING, "");
    }

    function testSetCategoryUnregisteredKeyReverts() public {
        MockPQC(PQC_KEYS).setKeyStatus(false, false, pubkey);
        bytes memory msg_ = vault.ruleMessage(FOOD, 0.2 ether, 0.5 ether, true, vault.ruleNonce());
        vm.expectRevert(AllowanceVault.GuardianKeyNotRegistered.selector);
        vault.setCategory(FOOD, 0.2 ether, 0.5 ether, true, _sign(msg_));
    }

    function testSetCategoryUnprovenKeyReverts() public {
        MockPQC(PQC_KEYS).setKeyStatus(true, false, pubkey);
        bytes memory msg_ = vault.ruleMessage(FOOD, 0.2 ether, 0.5 ether, true, vault.ruleNonce());
        vm.expectRevert(AllowanceVault.GuardianKeyNotProven.selector);
        vault.setCategory(FOOD, 0.2 ether, 0.5 ether, true, _sign(msg_));
    }

    function testSetCategoryEmptyPubkeyReverts() public {
        MockPQC(PQC_KEYS).setKeyStatus(true, true, new bytes(0));
        bytes memory msg_ = vault.ruleMessage(FOOD, 0.2 ether, 0.5 ether, true, vault.ruleNonce());
        vm.expectRevert(AllowanceVault.GuardianKeyNotRegistered.selector);
        vault.setCategory(FOOD, 0.2 ether, 0.5 ether, true, _sign(msg_));
    }

    // --- Nonces only move on success ---

    function testWithdrawFailureDoesNotIncrementNonce() public {
        bytes memory msg_ = vault.withdrawalMessage(recipient, 0.5 ether, HOSTING, vault.nonce());
        bytes memory bad = abi.encode(keccak256(abi.encode(bytes("other-key"), msg_)));
        vm.expectRevert(AllowanceVault.BadPqcSignature.selector);
        vault.withdraw(payable(recipient), 0.5 ether, HOSTING, bad);
        assertEq(vault.nonce(), 0);
    }

    function testSetCategoryFailureDoesNotIncrementRuleNonce() public {
        // setUp already made 2 rule changes.
        assertEq(vault.ruleNonce(), 2);
        bytes memory msg_ = vault.ruleMessage(FOOD, 0.2 ether, 0.5 ether, true, vault.ruleNonce());
        bytes memory bad = abi.encode(keccak256(abi.encode(bytes("other-key"), msg_)));
        vm.expectRevert(AllowanceVault.BadPqcSignature.selector);
        vault.setCategory(FOOD, 0.2 ether, 0.5 ether, true, bad);
        assertEq(vault.ruleNonce(), 2);
    }

    // --- Message binding ---

    function testWithdrawMessageBindsChainId() public {
        bytes memory m1 = vault.withdrawalMessage(recipient, 0.5 ether, HOSTING, 0);
        vm.chainId(999);
        bytes memory m2 = vault.withdrawalMessage(recipient, 0.5 ether, HOSTING, 0);
        assertTrue(keccak256(m1) != keccak256(m2));
    }

    function testWithdrawSignatureFromOtherChainReverts() public {
        bytes memory msg_ = vault.withdrawalMessage(recipient, 0.5 ether, HOSTING, vault.nonce());
        bytes memory sig = _sign(msg_);
        vm.chainId(999);
        vm.expectRevert(AllowanceVault.BadPqcSignature.selector);
        vault.withdraw(payable(recipient), 0.5 ether, HOSTING, sig);
    }

    function testWithdrawMessageBindsVaultAddress() public {
        AllowanceVault vault2 = new AllowanceVault(guardian);
        bytes memory m1 = vault.withdrawalMessage(recipient, 0.5 ether, HOSTING, 0);
        bytes memory m2 = vault2.withdrawalMessage(recipient, 0.5 ether, HOSTING, 0);
        assertTrue(keccak256(m1) != keccak256(m2));
    }

    function testWithdrawMessageDeterministic() public view {
        bytes memory m1 = vault.withdrawalMessage(recipient, 0.5 ether, HOSTING, 0);
        bytes memory m2 = vault.withdrawalMessage(recipient, 0.5 ether, HOSTING, 0);
        assertEq(keccak256(m1), keccak256(m2));
    }

    function testRuleMessageDeterministic() public view {
        bytes memory m1 = vault.ruleMessage(FOOD, 0.2 ether, 0.5 ether, true, 0);
        bytes memory m2 = vault.ruleMessage(FOOD, 0.2 ether, 0.5 ether, true, 0);
        bytes memory m3 = vault.ruleMessage(TOOLS, 0.2 ether, 0.5 ether, true, 0);
        assertEq(keccak256(m1), keccak256(m2));
        assertTrue(keccak256(m1) != keccak256(m3));
    }

    // --- Category accounting ---

    function testCategoriesAreIndependent() public {
        _withdraw(recipient, 1 ether, HOSTING);
        _withdraw(recipient, 1 ether, HOSTING);
        _withdraw(recipient, 1 ether, HOSTING);
        // Hosting is at its daily cap; tools is untouched.
        _withdraw(recipient, 0.5 ether, TOOLS);
        assertEq(vault.spentPerDay(HOSTING, block.timestamp / 1 days), 3 ether);
        assertEq(vault.spentPerDay(TOOLS, block.timestamp / 1 days), 0.5 ether);
    }

    function testSpentPerDayTrackedPerDay() public {
        uint256 day0 = block.timestamp / 1 days;
        _withdraw(recipient, 1 ether, HOSTING);
        vm.warp(block.timestamp + 2 days);
        uint256 day2 = block.timestamp / 1 days;
        _withdraw(recipient, 1 ether, HOSTING);
        assertEq(vault.spentPerDay(HOSTING, day0), 1 ether);
        assertEq(vault.spentPerDay(HOSTING, day2), 1 ether);
    }

    function testSetCategoryDisallowThenWithdrawReverts() public {
        _setCategory(FOOD, 0.2 ether, 0.5 ether, true);
        _setCategory(FOOD, 0.2 ether, 0.5 ether, false);
        bytes memory msg_ = vault.withdrawalMessage(recipient, 0.2 ether, FOOD, vault.nonce());
        vm.expectRevert(AllowanceVault.CategoryNotAllowed.selector);
        vault.withdraw(payable(recipient), 0.2 ether, FOOD, _sign(msg_));
    }

    function testSetCategoryReallowWorks() public {
        _setCategory(FOOD, 0.2 ether, 0.5 ether, true);
        _setCategory(FOOD, 0.2 ether, 0.5 ether, false);
        _setCategory(FOOD, 0.2 ether, 0.5 ether, true);
        _withdraw(recipient, 0.2 ether, FOOD);
        assertEq(vault.spentPerDay(FOOD, block.timestamp / 1 days), 0.2 ether);
    }

    function testCategoryZeroAndMax() public {
        _setCategory(0, 0.5 ether, 1 ether, true);
        _withdraw(recipient, 0.5 ether, 0);
        _setCategory(255, 0.1 ether, 0.2 ether, true);
        (bool allowed, uint256 perTx, uint256 daily) = vault.categories(255);
        assertTrue(allowed);
        assertEq(perTx, 0.1 ether);
        assertEq(daily, 0.2 ether);
    }

    function testWithdrawEmitsEvent() public {
        vm.expectEmit(true, true, true, true, address(vault));
        emit AllowanceVault.Withdrawn(recipient, 0.5 ether, HOSTING, 0);
        _withdraw(recipient, 0.5 ether, HOSTING);
    }

    // --- Events ---

    function testSetCategoryEmitsEvent() public {
        // setUp already made 2 rule changes, so the next one carries ruleNonce 2.
        vm.expectEmit(true, true, true, true, address(vault));
        emit AllowanceVault.CategorySet(FOOD, 0.2 ether, 0.5 ether, true, 2);
        _setCategory(FOOD, 0.2 ether, 0.5 ether, true);
    }

    function testReceiveEmitsDepositedEvent() public {
        vm.deal(address(this), 100 ether);
        vm.expectEmit(true, true, true, true, address(vault));
        emit AllowanceVault.Deposited(address(this), 1 ether);
        (bool ok,) = address(vault).call{value: 1 ether}("");
        assertTrue(ok);
        assertEq(address(vault).balance, 11 ether);
    }

    // --- perTxCap above dailyCap: the daily cap binds ---

    /// A category whose per-payment cap is looser than its daily cap: one
    /// payment can take the whole day, the next must wait for tomorrow.
    function testPerTxCapAboveDailyCapDailyBinds() public {
        _setCategory(FOOD, 10 ether, 3 ether, true);
        _withdraw(recipient, 3 ether, FOOD);
        bytes memory msg_ = vault.withdrawalMessage(recipient, 1, FOOD, vault.nonce());
        vm.expectRevert(AllowanceVault.OverDailyCap.selector);
        vault.withdraw(payable(recipient), 1, FOOD, _sign(msg_));
    }

    // --- Fuzz ---

    function testFuzz_WithdrawWithinCaps(uint256 amount) public {
        amount = bound(amount, 1, 1 ether);
        _withdraw(recipient, amount, HOSTING);
        assertEq(address(vault).balance, 10 ether - amount);
        assertEq(vault.spentPerDay(HOSTING, block.timestamp / 1 days), amount);
    }

    function testFuzz_WithdrawOverPerTxCapReverts(uint256 amount) public {
        amount = bound(amount, 1 ether + 1, 100 ether);
        bytes memory msg_ = vault.withdrawalMessage(recipient, amount, HOSTING, vault.nonce());
        vm.expectRevert(AllowanceVault.OverPerTxCap.selector);
        vault.withdraw(payable(recipient), amount, HOSTING, _sign(msg_));
    }

    function testFuzz_SetCategoryRoundTrip(uint256 perTx, uint256 daily) public {
        perTx = bound(perTx, 0, 100 ether);
        daily = bound(daily, 0, 100 ether);
        _setCategory(TOOLS, perTx, daily, true);
        (bool allowed, uint256 gotPerTx, uint256 gotDaily) = vault.categories(TOOLS);
        assertTrue(allowed);
        assertEq(gotPerTx, perTx);
        assertEq(gotDaily, daily);
    }
}

/// A payee whose fallback always reverts, so the vault's transfer fails.
contract RevertingReceiver {
    receive() external payable {
        revert("no payments here");
    }
}
