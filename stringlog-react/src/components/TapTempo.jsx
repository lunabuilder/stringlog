import { useRef, useState } from 'react'

// 탭 템포 보정: 자동 분석이 틀렸을 때 유저가 직접 박자에 맞춰 클릭 → 실측 BPM 계산
// (하드코딩이 아니라 유저의 실시간 입력을 그대로 측정하는 방식)
export default function TapTempo({ visible, setLastAnalysis }) {
  const tapTimestamps = useRef([])
  const [tapResult, setTapResult] = useState('')
  const [pendingBpm, setPendingBpm] = useState(null)

  if (!visible) return null

  const handleTap = () => {
    const now = performance.now()
    tapTimestamps.current.push(now)
    // 2초 이상 텀이 생기면 새로 측정 시작 (리셋)
    if (
      tapTimestamps.current.length > 1 &&
      now - tapTimestamps.current[tapTimestamps.current.length - 2] > 2000
    ) {
      tapTimestamps.current = [now]
    }

    if (tapTimestamps.current.length < 4) {
      setTapResult(`${tapTimestamps.current.length}회 클릭됨 (최소 4회 필요)`)
      setPendingBpm(null)
      return
    }

    const intervals = []
    for (let i = 1; i < tapTimestamps.current.length; i++) {
      intervals.push(tapTimestamps.current[i] - tapTimestamps.current[i - 1])
    }
    const avgIntervalMs = intervals.reduce((a, b) => a + b, 0) / intervals.length
    const tappedBpm = Math.round(60000 / avgIntervalMs)

    setTapResult(`탭 측정 BPM: ${tappedBpm} — 적용하려면 아래 버튼을 누르세요`)
    setPendingBpm(tappedBpm)
  }

  const handleApply = () => {
    setLastAnalysis((prev) =>
      prev ? { ...prev, bpm: pendingBpm, bpmSource: 'tap-corrected' } : prev,
    )
    setTapResult(`✅ ${pendingBpm} BPM으로 보정 완료`)
    setPendingBpm(null)
  }

  return (
    <div style={{ marginTop: '10px' }}>
      <div style={{ fontSize: '12px', color: '#7a7a88', marginBottom: '6px' }}>
        자동 분석 BPM이 실제와 다른가요? 곡의 박자에 맞춰 아래 버튼을 4번 이상 눌러 직접 측정할 수 있습니다.
      </div>
      <button type="button" style={{ background: '#2a2a35' }} onClick={handleTap}>
        🥁 탭 템포로 보정 (여기를 박자에 맞춰 클릭)
      </button>
      <div style={{ fontSize: '12px', color: '#9a9aa5', marginTop: '6px' }}>
        {tapResult}
        {pendingBpm !== null && (
          <button
            type="button"
            style={{ marginTop: '8px', display: 'block' }}
            onClick={handleApply}
          >
            이 값({pendingBpm} BPM)으로 적용
          </button>
        )}
      </div>
    </div>
  )
}
