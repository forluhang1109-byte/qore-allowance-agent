// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {AllowanceVault} from "../src/AllowanceVault.sol";

/// Deploys the allowance vault with a first deposit. The guardian defaults to
/// the deployer. Run only inside a live scoped EVM window on the testnet:
///   pnpm window:scoped   (opens the window, hybrid-signed)
///   pnpm deploy:testnet  (forge script ... --broadcast)
///   forge script script/Deploy.s.sol --rpc-url qorechain_testnet --broadcast
contract DeployAllowanceVault is Script {
    function run() external {
        uint256 key = vm.envUint("PRIVATE_KEY");
        address guardian = vm.envOr("GUARDIAN", vm.addr(key));
        uint256 deposit = vm.envOr("VAULT_DEPOSIT_WEI", uint256(1 ether));
        vm.startBroadcast(key);
        AllowanceVault vault = new AllowanceVault{value: deposit}(guardian);
        vm.stopBroadcast();
        console.log("AllowanceVault", address(vault));
        console.log("guardian      ", guardian);
        console.log("deposit (wei) ", deposit);
    }
}
