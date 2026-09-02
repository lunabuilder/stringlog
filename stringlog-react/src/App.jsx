import { useState } from 'react'
import { useWallet } from './hooks/useWallet'
import WalletConnect from './components/WalletConnect'
import TrackSelector from './components/TrackSelector'
import AudioUploader from './components/AudioUploader'
import MintButton from './components/MintButton'
import StatusBox from './components/StatusBox'
import './App.css'

function App() {
  const { userAddress, contract, connecting, connect } = useWallet()

  const [previewTrack, setPreviewTrack] = useState(null)
  const [selectedTrack, setSelectedTrack] = useState(null)
  const [diChecked, setDiChecked] = useState(false)
  const [needsAttention, setNeedsAttention] = useState(false)
  const [selectedTrackInfo, setSelectedTrackInfo] = useState('')
  const [lastAnalysis, setLastAnalysis] = useState(null)
  const [status, setStatus] = useState(null)

  const showStatus = (message, type = 'info') => setStatus({ message, type })

  const walletConnected = Boolean(userAddress)

  const handleConnect = async () => {
    try {
      await connect()
      showStatus('지갑이 연결되었습니다. 다음 단계로 진행하세요.', 'success')
    } catch (err) {
      console.error(err)
      showStatus('지갑 연결 실패: ' + err.message, 'error')
    }
  }

  const handleSelectA = () => {
    setSelectedTrack('A')
    setSelectedTrackInfo('선택됨: 트랙 A (AI 작곡용)')
  }

  const handleSelectB = () => {
    if (!diChecked) {
      setSelectedTrackInfo('⚠️ 아래 체크박스에 동의해야 트랙 B를 선택할 수 있습니다.')
      setNeedsAttention(true)
      setTimeout(() => setNeedsAttention(false), 900)
      return
    }
    setSelectedTrack('B')
    setSelectedTrackInfo('선택됨: 트랙 B (가상악기용) · DI 녹음 확인됨')
  }

  return (
    <div className="card">
      <h1>🎸 StringLog</h1>
      <div className="sub">연습 기록을 온체인 인증 배지로 남기기 (GIWA Testnet)</div>

      <WalletConnect address={userAddress} connecting={connecting} onConnect={handleConnect} />

      <TrackSelector
        previewTrack={previewTrack}
        diChecked={diChecked}
        onDiCheckedChange={setDiChecked}
        needsAttention={needsAttention}
        selectedTrackInfo={selectedTrackInfo}
        onPreview={setPreviewTrack}
        onSelectA={handleSelectA}
        onSelectB={handleSelectB}
      />

      <AudioUploader
        selectedTrack={selectedTrack}
        disabled={!(walletConnected && selectedTrack)}
        lastAnalysis={lastAnalysis}
        setLastAnalysis={setLastAnalysis}
        showStatus={showStatus}
      />

      <MintButton contract={contract} lastAnalysis={lastAnalysis} showStatus={showStatus} />

      <StatusBox status={status} />
    </div>
  )
}

export default App
