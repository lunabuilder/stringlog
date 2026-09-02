export default function TrackSelector({
  previewTrack,
  diChecked,
  onDiCheckedChange,
  needsAttention,
  selectedTrackInfo,
  onPreview,
  onSelectA,
  onSelectB,
}) {
  return (
    <div className="step">
      <div className="step-label">Step 2 · 이 연주는 어디에 쓰일까요?</div>
      <div className="track-grid">
        <div
          className={`track-card ${previewTrack === 'A' ? 'selected' : ''} ${
            previewTrack === 'B' ? 'dimmed' : ''
          }`}
          style={{ cursor: 'pointer' }}
          onClick={() => onPreview('A')}
        >
          <span className="track-badge accent">추천</span>
          <div className="track-title">🎙️ 트랙 A · AI 작곡용</div>
          <div className="track-desc">Suno, Udio 같은 AI 작곡 기업에 공급</div>
          <ul className="track-list">
            <li>✅ 스마트폰 마이크 녹음 가능</li>
            <li>✅ 까다로운 조건 없이 바로 시작</li>
          </ul>
          <div className="track-extra-slot"></div>
          <button onClick={onSelectA}>이 트랙 선택</button>
        </div>

        <div
          className={`track-card ${previewTrack === 'B' ? 'selected' : ''} ${
            previewTrack === 'A' ? 'dimmed' : ''
          } ${needsAttention ? 'needs-attention' : ''}`}
          style={{ cursor: 'pointer' }}
          onClick={() => onPreview('B')}
        >
          <span className="track-badge">고급</span>
          <div className="track-title">🔌 트랙 B · 가상악기용</div>
          <div className="track-desc">Neural DSP 같은 가상악기 기업에 공급</div>
          <ul className="track-list">
            <li>✅ 오디오 인터페이스 DI 녹음 필수</li>
            <li>✅ 엄격한 품질 게이트 적용</li>
          </ul>
          <label
            className="track-extra-slot"
            style={{
              display: 'flex',
              alignItems: 'flex-start',
              gap: '6px',
              fontSize: '11px',
              color: '#c5c5cc',
              lineHeight: '1.4',
              outline: needsAttention ? '2px solid #ffb84d' : 'none',
            }}
          >
            <input
              type="checkbox"
              checked={diChecked}
              onChange={(e) => onDiCheckedChange(e.target.checked)}
              style={{ marginTop: '2px', flexShrink: 0 }}
            />
            <span>이 녹음은 오디오 인터페이스로 다이렉트 녹음(DI)했습니다</span>
          </label>
          <button onClick={onSelectB}>이 트랙 선택</button>
        </div>
      </div>
      <div className="wallet-addr">{selectedTrackInfo}</div>
    </div>
  )
}
