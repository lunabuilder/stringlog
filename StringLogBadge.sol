// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract StringLogBadge is ERC721, Ownable {
    uint256 private _nextTokenId;

    mapping(uint256 => string) public practiceRecord;

    constructor() ERC721("StringLog Practice Badge", "SLPB") Ownable(msg.sender) {}

    function mintBadge(string memory recordURI) public returns (uint256) {
        uint256 tokenId = _nextTokenId++;
        _safeMint(msg.sender, tokenId);
        practiceRecord[tokenId] = recordURI;
        return tokenId;
    }

    // Soulbound: 전송 막기
    function _update(address to, uint256 tokenId, address auth)
        internal
        override
        returns (address)
    {
        address from = _ownerOf(tokenId);
        require(from == address(0) || to == address(0), "Soulbound: non-transferable");
        return super._update(to, tokenId, auth);
    }
}