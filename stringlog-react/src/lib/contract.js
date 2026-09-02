// ⚠️ 컨트랙트 배포 후 아래 두 값을 채워주세요
export const CONTRACT_ADDRESS = '0xc0f19a222538f809a695758B73331dc813404430' // GIWA Sepolia 배포 완료

export const CONTRACT_ABI = [
  'function mintBadge(string memory recordURI) public returns (uint256)',
]

export const GIWA_CHAIN_ID_HEX = '0x164ce' // 91342 (16진수, 정정됨)
export const GIWA_RPC = 'https://sepolia-rpc.giwa.io'
export const GIWA_EXPLORER = 'https://sepolia-explorer.giwa.io'
