# 회원 기능 개발본

운영 전환 금지. member-auth.js ENABLED=false, member-api MEMBER_ENABLED 미설정, MAIL_ENABLED 미설정 유지.
member-publishing.sql은 이미 적용됨. member-api.js는 Supabase member-api 소스. JWT 게이트 대신 함수 내 getUser 및 DB 세션·관리자 검사를 사용. feed는 공개 발행본만, drain은 서버 전용 x-worker 검사.
기존 CMS 및 Stibee 구독자와 새 매거진은 별도이며 기존 글을 변경하지 않음.

## 공개 전 확인

- 비공개 테스트에서 Auth 가입 제한, 리디렉션 허용 목록, 인증과 재설정의 PKCE 동일 브라우저 및 오류 처리, 기존 ConfirmationURL로 초대 시 redirect_to를 /invite.html로 지정하고 해당 주소를 허용 목록에 추가. TokenHash 방식도 지원. 이전 초대는 재사용하지 말 것.
- 인증 완료한 소유자 UUID 확인 후 관리자 지정. 두 계정으로 권한 격리, 관리자 탈퇴 보호, 일반 회원 실제 삭제와 로그아웃 확인.
- SDK 버전 및 무결성, PC 및 모바일 레이아웃, 개인정보 처리방침 초안과 기존 안내 일치 여부 확인.
- 서버 비밀 저장소에 BREVO_API_KEY, MAGAZINE_SENDER 등록 완료. SMTP 비밀번호와 API 키는 별개. 테스트 발송과 발신자 확인 후에만 MAIL_ENABLED=yes 사용.
- 발행 직후 최대 5건 처리. member-schedule.sql 적용 완료. 나머지는 10분마다 일회용 티켓으로 처리. ddlelab_private.worker.enabled는 검증 전 false 유지. 24시간 100건은 내부 상한이며 SMTP 등과 합산한 무료 잔량 점검 필요. unknown/sending 건은 제공사 기록 확인 전 재전송 금지. sent는 API 접수 의미.
- 사이트 메뉴 연결 및 공개 가입 전환은 검증 후 별도 수행. 기존 GitHub Actions 변경 없음.

## 2026-12-17 검증 기록
- member-withdrawal.sql 적용 완료. 서버에서 탈퇴 전 역할을 판별하도록 두 열만 조회 허용.
- Supabase 임시 계정으로 가입 링크 생성과 토큰 검증, 로그아웃, 로그인, 복구 토큰 검증, 새 비밀번호 로그인, 프로필 저장 및 조회, 일반 계정 통계 거부, 탈퇴 성공 확인. 테스트 계정과 프로필, 세션 잔여 건수 0. 실제 수신 메일 클릭 및 PKCE 리디렉션은 별도 검증 필요.
- Qt WebEngine의 375px, 1440px 프레임에서 회원 화면 8개와 모의 프로필 저장, 초안 저장 확인. 실기기 및 외부 SDK 연결 테스트 제외.
- Brevo 설정 등록 및 sandbox 201 확인. 실발송 꺼짐. pg_net 공통 권한 잔존, 운영 전 접근 범위 점검.

## 관리자 인증 이후
- 승인된 초대 계정 인증 및 관리자 역할 확인. 예약 기록은 사용 후 삭제됨.
- 실제 등록된 관리자 세션의 ID를 이용한 DB 트랜잭션에서 대시보드, 초안 저장/수정/발행, 공개 피드 조회, 버전 충돌과 이중 발행 거부 검증 후 롤백. 브라우저 비밀번호 로그인과 구별.
- 비회원 서버 요청은 목록, 발행, 탈퇴 모두 401. 익명 REST 요청에서 net과 ddlelab_private 스키마는 406 PGRST106, 회원 프로필은 401. 직접 SQL의 pg_net 권한과 구분.
- 발신 주소 일치 확인. 메일 활성화 전 실제 수신과 발신자 표시, 철회 절차 확인 필요.
- 재설정은 전용 PKCE 저장소와 명시적 코드 교환을 사용. 요청한 브라우저에서 메일 링크를 열어야 함. 375px 및 1440px 모의 브라우저로 요청, 만료, 입력 불일치/성공, 로그인 실패 검사. 실 브라우저 비밀번호 재설정 후 관리자 로그인 검증이 남음.

## 운영 부분 배포 · 2026-12-17
- main 2e8f372 에 관리자 전용 로그인, 최초 비밀번호 설정 및 재설정, 통계와 초안 관리만 별도로 배포. 위 초기 진행 기록보다 이 절이 우선한다. 관리자 전용 화면은 admin-access.js와 admin-access.css를 사용한다.
- Supabase member-api v22는 일반 기능 비활성 중에도 관리자 인증 후 list/read/save/discard만 허용. 배포 후 인증 없는 목록 요청 401, 발행 및 발송 요청 403 확인.
- 관리자 한 명에게 보낸 Brevo 실메일 도착 확인. 구독자 대상 발행 및 자동 발송은 비활성.
- 운영 도메인에서 로그인과 재설정 양식, 미인증 대시보드 접근 시 로그인 이동 확인. 관리자 본인이 같은 브라우저에서 비밀번호 설정 후 로그인 확인 필요.
- 전체 공개 전 main과 이 브랜치의 login.html, reset-password.html, member-admin.html 변경을 조정하고 전체 흐름을 다시 검증할 것. 기존 운영 회원가입 안내와 CMS 유지.

## 운영 업데이트
- 관리자 비밀번호 변경 및 로그인 확인. 운영에는 admin-access.js와 admin-access.css를 사용. 버튼 처리 중 표시, 중복 클릭 차단, 비밀번호 조건 안내 반영.
- member-web.sql 적용. 웹 전용 발행과 공개 취소는 publish_web 및 retract_web 사용. 이전 메뉴에서 저장한 초안에 적용 가능. 기존 게시물은 보존. 구독자 발송과 별도 처리.
- member-api v23은 feed와 관리자 웹 발행·공개 취소를 지원. 공개 목록은 /issues.html, 인사이트 /magazine.html에서 연결. 검증용 발행은 모두 롤백.
- PR 전체 병합 시 main의 관리자 로그인·통계·발행 UI를 유지하도록 충돌 해결 필수. 아직 가입 및 자동 발송은 활성화하지 않음.
- 발송 보관 기간 및 본문 저장 설정 확인 전 처리방침은 초안. 참고 https://help.brevo.com/hc/en-us/articles/4415743225746 및 https://help.brevo.com/hc/en-us/articles/360001005510
