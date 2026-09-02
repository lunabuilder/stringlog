import { useState } from 'react'
import { GIWA_EXPLORER } from '../lib/contract'

export default function MintButton({ contract, lastAnalysis, showStatus }) {
  const [minting, setMinting] = useState(false)
  const [minted, setMinted] = useState(false)
  const [attempted, setAttempted] = useState(false)

  const handleMint = async () => {
    if (!contract) {
      showStatus('먼저 지갑을 연결해주세요.', 'error')
      return
    }
    if (!lastAnalysis) {
      showStatus('먼저 연주 파일을 업로드하고 분석을 완료해주세요.', 'error')
      return
    }

    setAttempted(true)
    setMinting(true)
    showStatus('트랜잭션을 전송하는 중입니다. 메타마스크에서 승인해주세요.', 'info')

    try {
      const diInfo = lastAnalysis.track === 'B' ? '/DI:confirmed' : ''
      const recordURI = `Track:${lastAnalysis.track}${diInfo} / QualityPass:${lastAnalysis.qualityPass} / SNR:${lastAnalysis.snrDb}dB / File:${lastAnalysis.fileName} / BPM:${lastAnalysis.bpm}(${lastAnalysis.bpmSource || 'auto'}) / Key:${lastAnalysis.key} / Stability:${lastAnalysis.stability} / Duration:${lastAnalysis.duration} / ${new Date().toISOString()}`
      const tx = await contract.mintBadge(recordURI)

      showStatus(
        <>
          트랜잭션 전송됨. 컨펌 대기 중...
          <br />
          Tx Hash: {tx.hash}
        </>,
        'info',
      )

      const receipt = await tx.wait()

      showStatus(
        <>
          🎉 배지 발행 완료! 메타마스크 자산 목록에서 확인하세요.
          <br />
          Tx Hash: {receipt.transactionHash}
          <br />
          <a
            href={`${GIWA_EXPLORER}/tx/${receipt.transactionHash}`}
            target="_blank"
            rel="noreferrer"
            style={{ color: '#7fb3ff' }}
          >
            익스플로러에서 보기 →
          </a>
        </>,
        'success',
      )
      setMinted(true)
    } catch (err) {
      console.error(err)
      showStatus('배지 발행 실패: ' + err.message, 'error')
    } finally {
      setMinting(false)
    }
  }

  return (
    <div className="step">
      <div className="step-label">Step 4 · 온체인 인증 배지 발행</div>
      <button disabled={!lastAnalysis || minting || minted} onClick={handleMint}>
        {minted ? '✅ 배지 발행 완료' : minting ? '처리 중...' : attempted ? '다시 시도' : '배지 발행하기'}
      </button>
    </div>
  )
}
