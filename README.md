# Knol Chronicles · 시대유랑기

시대를 여행하는 로컬 RPG의 첫 그래픽 시제품. 솔내장은 조선을 모티브로 만든 가상의 장터다. ‘내년 봄의 씨앗’은 홍길동을 주인공으로 쓴 창작 미션이다.

## 솔내장 맵 공방

[편집기 열기](editor/index.html) · [사용법과 빌드](editor/README.md) · [월드 설계](docs/world/README.md) · [제작 규격](docs/world/authoring.md) · [성능 예산](docs/world/performance.md)

주막과 장독 등을 배치하고 전우치로 길을 시험한다. `node editor/build.cjs`로 만든 solnae-editor.html에서는 편집한 맵을 플레이용 HTML로 내보낼 수 있다.

## 실행

압축을 풀고 index.html을 브라우저에서 연다. 별도 설치, 로그인, 서버, 외부 이미지, 네트워크 요청이 없다. 한글 표시는 기기 글꼴을 사용한다.

주막 앞 연이를 누른 뒤 오른쪽 산적을 누르면 길동이 다가가 바람술을 쓴다. 다시 연이에게 돌아간다. 산적 가까이에서 바람술 버튼을 직접 눌러도 된다. 이동 범위는 장터 길이다. 좁은 화면에서는 좌우 버튼으로 시야를 이동한다. 키보드 방향키와 스페이스도 지원한다.

진행 단계, 옷 색, 낮과 밤은 localStorage에 저장한다. 파일로 직접 열 때 저장 가능 여부는 브라우저에 따라 다르다. 다시 시작은 임무와 위치만 초기화한다.

## 수정 위치

| 파일 | 담당 |
| --- | --- |
| worlds/joseon/world.js | 건물 배치, 배역과 의상, 미션 단계와 대사 |
| worlds/joseon/art.js | 초가와 기와 지붕, 나무, 산, 길, 하천, 다리 |
| worlds/joseon/actors.js | 공통 신체와 의상, 걸음과 호흡, 물결과 조명 |
| engine/canvas.js | 좌표 변환, 도형, 시드 난수와 정적 캔버스 |
| engine/game.js | 입력, 화면 추적, 이동, 저장과 효과 |
| index.html | 조작 패널과 스크립트 로드 순서 |

건물은 [중심 x, 바닥 y, 배율, 간판]으로 추가한다. 간판이 초가면 볏짚 지붕이 된다. 기와 처마는 house 함수에서 변경하면 주막과 객주에 동시에 적용된다. 인물은 발밑을 기준으로 그린다. actor에서 몸통과 팔다리, 모자 등을 조정한다. 첫 세 배역 순서는 길동, 연이, 산적으로 유지한다.

정적 배경은 시작 시 2배 해상도로 한 번 만든다. 움직이는 인물은 발 위치 순으로 정렬한다. 아직 한 월드만 실행한다. 시대를 추가할 때는 game.js의 저장 키, 이동 경계, 배역 참조와 목표 표시를 월드 설정으로 먼저 옮긴다.

## 개발 확인

- Node.js에서 node tests/play.cjs 로 미션과 저장을 검증한다. 기본 검사는 렌더링을 모의 처리한다.
- 선택 사항으로 @napi-rs/canvas가 설치된 개발 환경에서 node tests/play.cjs scene.png 로 캔버스 출력도 확인한다.
- node build.cjs 로 단일 실행 파일 knol-chronicles.html을 만든다. 소스 수정 후 다시 생성한다.


## 전우치 · 부채 3연격

[제작 및 인수인계](characters/woochi/README.md) · [제작 엔진](characters/woochi/source) · [게임용 시트](characters/woochi/runtime) · [비교 영상](characters/woochi/compare.mp4)

저장소를 내려받아 characters/woochi/woochi-rig.html을 브라우저로 열면 8방향 동작을 확인할 수 있다. 기존 솔내장 미션과 별도로 관리한다.
