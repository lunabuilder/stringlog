import { useState, useCallback } from 'react'
import { ethers } from 'ethers'
import { CONTRACT_ADDRESS, CONTRACT_ABI, GIWA_CHAIN_ID_HEX, GIWA_RPC } from '../lib/contract'

export function useWallet() {
  const [userAddress, setUserAddress] = useState(null)
  const [contract, setContract] = useState(null)
  const [connecting, setConnecting] = useState(false)

  const connect = useCallback(async () => {
    if (!window.ethereum) {
      throw new Error('메타마스크가 설치되어 있지 않습니다.')
    }

    setConnecting(true)
    try {
      // GIWA Sepolia 네트워크로 전환 시도 (없으면 추가)
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: GIWA_CHAIN_ID_HEX }],
        })
      } catch (switchError) {
        if (switchError.code === 4902) {
          await window.ethereum.request({
            method: 'wallet_addEthereumChain',
            params: [
              {
                chainId: GIWA_CHAIN_ID_HEX,
                chainName: 'Giwa Sepolia',
                rpcUrls: [GIWA_RPC],
                nativeCurrency: { name: 'ETH', symbol: 'ETH', decimals: 18 },
                blockExplorerUrls: ['https://sepolia-explorer.giwa.io'],
              },
            ],
          })
        } else {
          throw switchError
        }
      }

      await window.ethereum.request({ method: 'eth_requestAccounts' })
      const provider = new ethers.providers.Web3Provider(window.ethereum)
      const signer = provider.getSigner()
      const address = await signer.getAddress()

      const badgeContract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer)

      setUserAddress(address)
      setContract(badgeContract)
      return address
    } finally {
      setConnecting(false)
    }
  }, [])

  return { userAddress, contract, connecting, connect }
}
