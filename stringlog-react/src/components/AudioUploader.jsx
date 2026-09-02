import { useRef, useState } from 'react'
import { analyze } from 'web-audio-beat-detector'
import {
  checkAudioQuality,
  detectBeatIntervals,
  detectKey,
  calcRhythmStability,
} from '../lib/audioAnalysis'
import TapTempo from './TapTempo'

export default function AudioUploader({ selectedTrack, disabled, lastAnalysis, setLastAnalysis, showStatus }) {
  const fileInputRef = useRef(null)
  const [analyzing, setAnalyzing] = useState(false)
  const [qualityGate, setQualityGate] = useState(null)

  const handleFileChange = async (e) => {
    const file = e.target.files[0]
    if (!file) return

    setLastAnalysis(null)
    setQualityGate(null)
    setAnalyzing(true)
    showStatus('오디오 파일을 분석하는 중입니다...', 'info')

    try {
      const arrayBuffer = await file.arrayBuffer()
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)()
      const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer)

      // 트랙 A/B 최소 품질 게이트: 노이즈/클리핑 체크 (순수 신호처리, AI 불필요)
      const quality = checkAudioQuality(audioBuffer, selectedTrack)
      setQualityGate(quality)

      const { intervals } = detectBeatIntervals(audioBuffer) // 리듬 안정도 계산용 (보조 지표)

      let bpm
      let bpmMeta = ''
      try {
        bpm = await analyze(audioBuffer) // 검증된 오픈소스 라이브러리로 실제 BPM 분석
      } catch (bpmErr) {
        console.error('BPM 라이브러리 분석 실패, 자체 알고리즘으로 대체:', bpmErr)
        const fallback = detectBeatIntervals(audioBuffer)
        bpm = fallback.bpm
        bpmMeta = ' (보조 알고리즘)'
      }

      const key = detectKey(audioBuffer)
      const stability = calcRhythmStability(intervals)
      const duration = audioBuffer.duration.toFixed(1) + '초'

      const analysis = {
        bpm: bpm ? Number(bpm).toFixed(0) : '측정 실패',
        bpmSource: 'auto',
        bpmMeta,
        duration,
        key: key || '측정 실패',
        stability: stability !== null ? stability + '점' : '측정 실패',
        fileName: file.name,
        track: selectedTrack,
        qualityPass: quality.pass,
        snrDb: quality.snrDb,
      }

      setLastAnalysis(analysis)
      setAnalyzing(false)
      showStatus('분석 완료. 배지를 발행할 수 있습니다.', 'success')
    } catch (err) {
      console.error(err)
      setAnalyzing(false)
      showStatus('오디오 분석 실패: ' + err.message, 'error')
    } finally {
      e.target.value = ''
    }
  }

  return (
    <div className="step">
      <div className="step-label">Step 3 · 연주 업로드 (실제 분석)</div>
      <input
        type="file"
        ref={fileInputRef}
        accept="audio/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
      <button disabled={disabled || analyzing} onClick={() => fileInputRef.current.click()}>
        {lastAnalysis ? `✅ ${lastAnalysis.fileName}` : '🎵 연주 파일 선택'}
      </button>

      {analyzing && (
        <div style={{ fontSize: '13px', color: '#7a7a88', marginTop: '8px' }}>
          분석 중... 잠시만 기다려주세요
        </div>
      )}

      {qualityGate && (
        <div
          style={{
            marginTop: '10px',
            fontSize: '13px',
            padding: '10px 12px',
            borderRadius: '8px',
            background: '#1e2a3a',
            color: '#7fb3ff',
          }}
        >
          {qualityGate.pass ? (
            <>
              ✅ 녹음 상태가 양호해 보입니다
              <div style={{ fontSize: '10px', color: '#5a7a9a', marginTop: '4px' }}>
                (참고용 자동 측정 · 잡음 적음 · 찌그러짐 적음)
              </div>
            </>
          ) : (
            <>
              ℹ️ 녹음 상태를 참고해주세요 — 디스토션 같은 의도된 사운드는 자동 측정이 부정확할 수 있어요
              <div style={{ fontSize: '10px', color: '#5a7a9a', marginTop: '4px' }}>
                (참고용 자동 측정 · 잡음 또는 찌그러짐이 다소 감지됨)
              </div>
            </>
          )}
        </div>
      )}

      {lastAnalysis && (
        <div className="analysis">
          <div>
            <span>BPM (자동 분석, 추정치)</span>
            <span title="BPM은 자동 분석 추정치입니다. 오차가 있을 수 있으며, 아래 탭 템포로 직접 보정할 수 있습니다.">
              {lastAnalysis.bpm}
              {lastAnalysis.bpmSource === 'tap-corrected' ? ' (탭 보정)' : ''}
            </span>
          </div>
          <div>
            <span>재생 길이</span>
            <span>{lastAnalysis.duration}</span>
          </div>
          <div>
            <span>Key (추정)</span>
            <span>{lastAnalysis.key}</span>
          </div>
          <div>
            <span>리듬 안정도</span>
            <span>{lastAnalysis.stability}</span>
          </div>
          <div style={{ gridColumn: 'span 2', fontSize: '11px', color: '#7a7a88' }}>
            ※ 스타일 분류는 학습된 AI 모델이 필요해 정식 버전에서 제공 예정
          </div>
        </div>
      )}

      <TapTempo visible={Boolean(lastAnalysis)} setLastAnalysis={setLastAnalysis} />
    </div>
  )
}
