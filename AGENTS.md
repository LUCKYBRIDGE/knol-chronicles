# 시대유랑기
C:/ai_dev/AGENTS.md를 함께 적용한다. 별도 설치 없는 로컬 Canvas RPG다.
기존 index.html과 퀘스트 저장 키를 유지한다. editor/index.html은 별도 실행한다.
월드 변경 시 node tests/play.cjs, node tests/world-contract.cjs, node tests/editor.cjs와 파일 실행을 확인한다. 오프라인 패키지 변경 시 원본과 단일 HTML 양쪽에서 저장 후 재실행을 확인한다.
에디터는 로컬 도구이며 에이전트 메시지를 렌더링하지 않아 A2UI를 사용하지 않는다.
