export default function WalletConnect({ address, connecting, onConnect }) {
  const connected = Boolean(address)

  return (
    <div className="step">
      <div className="step-label">Step 1 · 지갑 연결</div>
      <button onClick={onConnect} disabled={connected || connecting}>
        {connected ? '✅ 지갑 연결됨' : connecting ? '연결 중...' : '지갑 연결하기'}
      </button>
      {connected && <div className="wallet-addr">연결됨: {address}</div>}
    </div>
  )
}
