# StringLog

![License](https://img.shields.io/badge/license-MIT-blue)
![Network](https://img.shields.io/badge/network-GIWA%20Sepolia-8B7CF6)
![Solidity](https://img.shields.io/badge/solidity-%5E0.8.20-363636)

연주자에게는 보상을, AI·가상악기 기업에게는 합법적 데이터를 공급하는 온체인 플랫폼

## 개요

연주자가 연습을 업로드하면 브라우저에서 즉시 BPM · Key · 리듬 안정도를 실측 분석하고, 그 기록을 온체인 인증 배지(Soulbound Token)로 발행한다. 
동의한 데이터는 AI 작곡·가상악기 기업에 라이선스되며, 그 수익은 스마트 컨트랙트를 통해 기여자에게 투명하게 정산된다.

## 배포 정보

| 항목 | 내용 |
|---|---|
| 네트워크 | GIWA Sepolia Testnet |
| 컨트랙트 주소 | `0xc0f19a222538f809a695758B73331dc813404430` |
| 검증 상태 | Verified · exact match ([GIWA Explorer](https://sepolia-explorer.giwa.io/address/0xc0f19a222538f809a695758B73331dc813404430?tab=contract)) |
| 표준 | ERC-721 기반 Soulbound (양도 불가) |
| 라이선스 | MIT |

## 구성

```
.
├── stringlog-react/    # 프론트엔드 (React + Vite, 지갑 연결·오디오 분석·배지 발행)
├── index.html          # 프론트엔드 초기 버전 (vanilla JS, 참고용으로 보존)
└── StringLogBadge.sol  # 스마트 컨트랙트 (Soulbound Token)
```

## Tech Stack

- **Frontend**: React (Vite) + Web Audio API + ethers.js — npm 기반 빌드 구조로 이식 완료 (`stringlog-react/`)
- **Contract**: Solidity (OpenZeppelin ERC-721 상속)
- **오디오 분석**: BPM(web-audio-beat-detector), Key(Goertzel + Krumhansl-Schmuckler), 리듬 안정도(비트 간격 변동계수), 음질 참고 지표(SNR + 클리핑 감지) — 모두 브라우저 내에서 실행, 서버/외부 AI API 불필요

## 실행 방법

```bash
cd stringlog-react
npm install
npm run dev
```

브라우저에서 `http://localhost:5173` 접속 (MetaMask 확장 프로그램 필요). 지갑 연결 시 GIWA Sepolia 네트워크가 자동으로 추가/전환된다.

> 참고: 루트의 `index.html`은 리팩토링 이전 vanilla JS 버전으로, 브라우저에서 바로 열어도 동일하게 동작한다.
