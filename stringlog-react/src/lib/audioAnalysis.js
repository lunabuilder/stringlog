// 순수 오디오 분석 로직 (React와 무관, index.html의 로직을 그대로 이식)

// 음질 체크: 클리핑(찌그러짐) 비율 + 대략적인 SNR 추정
// 순수 신호처리(DSP)만 사용, AI 모델 불필요
// 트랙 B(가상악기용)는 트랙 A(AI 작곡용)보다 훨씬 엄격한 기준 적용
export function checkAudioQuality(audioBuffer, track) {
  const channelData = audioBuffer.getChannelData(0)
  const sampleRate = audioBuffer.sampleRate

  // 1) 클리핑 감지: "연속으로 거의 동일한 값이 이어지는 평평한 구간(플래토)"만 진짜 클리핑으로 판정
  // 단순히 소리가 큰 것(디스토션/오버드라이브 톤 등 의도된 찌그러짐)과 구분하기 위함
  // 진짜 디지털 클리핑은 신호가 최대치에서 완전히 잘려 여러 샘플이 동일값으로 이어짐
  let clippedSampleCount = 0
  let plateauLength = 0
  for (let i = 1; i < channelData.length; i++) {
    const isNearCeiling = Math.abs(channelData[i]) > 0.98
    const isFlat = Math.abs(channelData[i] - channelData[i - 1]) < 0.001
    if (isNearCeiling && isFlat) {
      plateauLength++
      if (plateauLength >= 3) clippedSampleCount++ // 3개 이상 연속 평평해야 진짜 클리핑으로 인정
    } else {
      plateauLength = 0
    }
  }
  const clippingPct = ((clippedSampleCount / channelData.length) * 100).toFixed(2)

  // 2) SNR 추정: 프레임별 RMS를 구해, 가장 조용한 10%를 노이즈 바닥으로 간주
  const frameSize = Math.floor(sampleRate * 0.05) // 50ms 프레임
  const frameRms = []
  for (let start = 0; start + frameSize < channelData.length; start += frameSize) {
    let sumSq = 0
    for (let i = start; i < start + frameSize; i++) sumSq += channelData[i] * channelData[i]
    frameRms.push(Math.sqrt(sumSq / frameSize))
  }
  frameRms.sort((a, b) => a - b)
  const noiseFloor =
    frameRms.slice(0, Math.max(1, Math.floor(frameRms.length * 0.1))).reduce((a, b) => a + b, 0) /
    Math.max(1, Math.floor(frameRms.length * 0.1))
  const signalLevel =
    frameRms.slice(-Math.max(1, Math.floor(frameRms.length * 0.3))).reduce((a, b) => a + b, 0) /
    Math.max(1, Math.floor(frameRms.length * 0.3))
  const snrDb = noiseFloor > 0 ? (20 * Math.log10(signalLevel / noiseFloor)).toFixed(1) : '99.0'

  // 판정 기준: 트랙별 차등 적용
  // 트랙 A(AI 작곡용): 클리핑 1% 미만, SNR 10dB 이상
  // 트랙 B(가상악기용): 클리핑 0.1% 미만, SNR 20dB 이상 — 훨씬 엄격
  const thresholds = track === 'B' ? { clipping: 0.1, snr: 20 } : { clipping: 1, snr: 10 }
  const pass = Number(clippingPct) < thresholds.clipping && Number(snrDb) >= thresholds.snr

  return { pass, clippingPct, snrDb, thresholds }
}

// 실제 BPM(박자) 검출 알고리즘
// 방식: 저음역대(비트가 실리는 대역)를 필터링 → 에너지 피크 검출 → 피크 간격 히스토그램으로 BPM 추정
// 서버나 외부 AI를 쓰지 않고 브라우저 안에서 100% 실제로 계산됩니다.
// 보조 지표(리듬 안정도)용 비트 간격 추출. BPM 대표값은 검증된 라이브러리가 담당.
export function detectBeatIntervals(audioBuffer) {
  const sampleRate = audioBuffer.sampleRate
  const channelData = audioBuffer.getChannelData(0)

  // 1) 저역대 강조를 위한 간단한 이동평균 저역통과 필터
  const filtered = new Float32Array(channelData.length)
  const windowSize = Math.floor(sampleRate / 100) // 대략 10ms 윈도우
  let sum = 0
  for (let i = 0; i < channelData.length; i++) {
    sum += channelData[i]
    if (i >= windowSize) sum -= channelData[i - windowSize]
    filtered[i] = sum / windowSize
  }

  // 2) 에너지(진폭 제곱) 계산 후, 일정 구간마다 피크 검출
  const peakIntervals = []
  let lastPeakIndex = -1
  const minGap = Math.floor(sampleRate * 0.25) // 최소 0.25초 간격 (최대 240 BPM 제한)
  let threshold = 0

  for (let i = 1; i < filtered.length - 1; i++) {
    const energy = filtered[i] * filtered[i]
    threshold = threshold * 0.999 + energy * 0.001 // 적응형 임계값

    const isPeak =
      energy > threshold * 1.5 &&
      Math.abs(filtered[i]) > Math.abs(filtered[i - 1]) &&
      Math.abs(filtered[i]) > Math.abs(filtered[i + 1])

    if (isPeak && (lastPeakIndex === -1 || i - lastPeakIndex > minGap)) {
      if (lastPeakIndex !== -1) {
        peakIntervals.push(i - lastPeakIndex)
      }
      lastPeakIndex = i
    }
  }

  if (peakIntervals.length < 2) return { bpm: null, intervals: [] }

  // 3) 간격들을 BPM으로 환산 후 가장 빈번한 값(최빈값) 추정
  const bpmCandidates = peakIntervals
    .map((interval) => 60 / (interval / sampleRate))
    .filter((bpm) => bpm >= 40 && bpm <= 220)

  if (bpmCandidates.length === 0) return { bpm: null, intervals: peakIntervals }

  // 히스토그램(반올림 기준)으로 최빈 BPM 찾기
  const histogram = {}
  bpmCandidates.forEach((bpm) => {
    const bucket = Math.round(bpm / 2) * 2 // 2 단위로 묶음
    histogram[bucket] = (histogram[bucket] || 0) + 1
  })

  let bestBpm = bpmCandidates[0]
  let bestCount = 0
  for (const [bucket, count] of Object.entries(histogram)) {
    if (count > bestCount) {
      bestCount = count
      bestBpm = Number(bucket)
    }
  }

  return { bpm: bestBpm, intervals: peakIntervals }
}

// 리듬 안정도: 피크 간격들의 변동계수(CV)가 낮을수록(=박자가 일정할수록) 높은 점수
export function calcRhythmStability(intervals) {
  if (!intervals || intervals.length < 3) return null
  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length
  const variance = intervals.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / intervals.length
  const stdDev = Math.sqrt(variance)
  const cv = stdDev / mean // 변동계수: 작을수록 안정적
  const score = Math.max(0, Math.min(100, Math.round(100 * (1 - cv))))
  return score
}

// Key(음정) 추정: Goertzel 알고리즘으로 12개 음(피치클래스) 에너지를 구하고
// Krumhansl-Schmuckler 프로파일과 상관관계를 비교해 가장 가까운 조성(key)을 찾음
export function detectKey(audioBuffer) {
  const sampleRate = audioBuffer.sampleRate
  const channelData = audioBuffer.getChannelData(0)
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  const baseFreqs = [
    261.63, 277.18, 293.66, 311.13, 329.63, 349.23, 370.0, 392.0, 415.3, 440.0, 466.16, 493.88,
  ] // C4~B4

  const windowSize = 4096
  const hop = 8192
  const chroma = new Array(12).fill(0)

  function goertzel(samples, targetFreq, sr) {
    const k = Math.round((samples.length * targetFreq) / sr)
    const w = (2 * Math.PI * k) / samples.length
    const cosine = Math.cos(w)
    const coeff = 2 * cosine
    let q1 = 0,
      q2 = 0
    for (let i = 0; i < samples.length; i++) {
      const q0 = coeff * q1 - q2 + samples[i]
      q2 = q1
      q1 = q0
    }
    return Math.sqrt(q1 * q1 + q2 * q2 - q1 * q2 * coeff)
  }

  for (let start = 0; start + windowSize < channelData.length; start += hop) {
    const window = channelData.subarray(start, start + windowSize)
    for (let note = 0; note < 12; note++) {
      // 2~5 옥타브에 걸쳐 에너지를 합산 (기타 음역대 커버)
      for (let octave = -2; octave <= 1; octave++) {
        const freq = baseFreqs[note] * Math.pow(2, octave)
        chroma[note] += goertzel(window, freq, sampleRate)
      }
    }
  }

  // 정규화
  const maxVal = Math.max(...chroma) || 1
  const norm = chroma.map((v) => v / maxVal)

  // Krumhansl-Schmuckler 메이저/마이너 프로파일
  const majorProfile = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88]
  const minorProfile = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]

  function correlate(a, b) {
    const meanA = a.reduce((s, v) => s + v, 0) / a.length
    const meanB = b.reduce((s, v) => s + v, 0) / b.length
    let num = 0,
      denA = 0,
      denB = 0
    for (let i = 0; i < a.length; i++) {
      num += (a[i] - meanA) * (b[i] - meanB)
      denA += (a[i] - meanA) ** 2
      denB += (b[i] - meanB) ** 2
    }
    return num / Math.sqrt(denA * denB || 1)
  }

  let bestKey = null,
    bestScore = -Infinity,
    bestMode = 'major'
  for (let rotation = 0; rotation < 12; rotation++) {
    const rotatedChroma = [...norm.slice(rotation), ...norm.slice(0, rotation)]
    const majorScore = correlate(rotatedChroma, majorProfile)
    const minorScore = correlate(rotatedChroma, minorProfile)
    if (majorScore > bestScore) {
      bestScore = majorScore
      bestKey = rotation
      bestMode = 'major'
    }
    if (minorScore > bestScore) {
      bestScore = minorScore
      bestKey = rotation
      bestMode = 'minor'
    }
  }

  const keyName = noteNames[bestKey]
  return bestMode === 'major' ? `${keyName} Major` : `${keyName} Minor`
}
