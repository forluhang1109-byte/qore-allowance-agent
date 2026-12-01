// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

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
