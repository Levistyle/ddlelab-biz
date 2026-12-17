# 회원 기능 개발본

운영 전환 금지. member-auth.js ENABLED=false, member-api MEMBER_ENABLED 미설정, MAIL_ENABLED 미설정 유지.
member-publishing.sql은 이미 적용됨. member-api.js는 Supabase member-api 소스. JWT 게이트 대신 함수 내 getUser 및 DB 세션·관리자 검사를 사용. feed는 공개 발행본만, drain은 서버 전용 x-worker 검사.
기존 CMS 및 Stibee 구독자와 새 매거진은 별도이며 기존 글을 변경하지 않음.

## 공개 전 확인

- 비공개 테스트에서 Auth 가입 제한, 리디렉션 허용 목록, 인증과 재설정의 PKCE 동일 브라우저 및 오류 처리, 기존 ConfirmationURL로 초대 시 redirect_to를 /invite.html로 지정하고 해당 주소를 허용 목록에 추가. TokenHash 방식도 지원. 이전 초대는 재사용하지 말 것.
- 인증 완료한 소유자 UUID 확인 후 관리자 지정. 두 계정으로 권한 격리, 관리자 탈퇴 보호, 일반 회원 실제 삭제와 로그아웃 확인.
- SDK 버전 및 무결성, PC 및 모바일 레이아웃, 개인정보 처리방침 초안과 기존 안내 일치 여부 확인.
- 서버 비밀 저장소에 BREVO_API_KEY, MAGAZINE_SENDER 설정 필요. SMTP 비밀번호와 API 키는 별개. 테스트 발송과 발신자 확인 후에만 MAIL_ENABLED=yes 사용.
- 발행 직후 최대 5건 처리. member-schedule.sql 적용 완료. 나머지는 10분마다 일회용 티켓으로 처리. ddlelab_private.worker.enabled는 검증 전 false 유지. 24시간 100건은 내부 상한이며 SMTP 등과 합산한 무료 잔량 점검 필요. unknown/sending 건은 제공사 기록 확인 전 재전송 금지. sent는 API 접수 의미.
- 사이트 메뉴 연결 및 공개 가입 전환은 검증 후 별도 수행. 기존 GitHub Actions 변경 없음.
