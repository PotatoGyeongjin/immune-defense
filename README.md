# 면역 디펜스

고등학교 2학년 생명과학 「우리 몸의 방어 작용」 단원을 위한 타워디펜스형 학습 게임입니다.
대식세포, 보조 T림프구, B림프구, 세포독성 T림프구를 배치해 병원체를 막고, 실시간 항체 농도 그래프로 1차·2차 면역 반응을 비교하며, 웨이브마다 퀴즈를 풉니다.

## 설치 (Windows)

1. [Releases](https://github.com/PotatoGyeongjin/immune-defense/releases/latest)에서 `ImmuneDefense-Setup-x.y.z.exe`를 내려받습니다.
2. 실행하면 설치 마법사가 열립니다. 바탕화면과 시작 메뉴에 「면역 디펜스」 바로 가기가 만들어집니다.
3. 코드 서명이 없어서 Windows SmartScreen 경고가 뜰 수 있습니다. **추가 정보 → 실행**을 누르면 됩니다.

## 기능

- **게임**: 세포 배치, 백신, 기억세포, 혈중 항체 농도 그래프, 면역 일지
- **면역 도감**: 세포·병원체·개념 카드, 비특이적/체액성/세포성 면역 비교표
- **나의 기록**: 플레이 기록, 개념별 정답률, 성찰, CSV·결과 코드 복사
- **교사용**: 학급 결과 분석, 퀴즈 문항 편집, AI 문항 생성 프롬프트

기록은 PC에 저장되며(localStorage), 다시 실행해도 유지됩니다.

## 개발

```bash
npm install
npm start       # 앱 실행
npm run dist    # dist/ 에 설치 파일 생성
```

`v*` 태그를 푸시하면 GitHub Actions가 설치 파일을 빌드해 Releases에 올립니다.

```bash
npm version patch
git push --follow-tags
```
