# Auto HH3D — Web

Control plane tu tiên cho automation hoathinh3d: đăng ký môn đồ → tông môn duyệt → khai đàn,
rồi automation **chạy trên server** dù đạo hữu đã tắt trình duyệt. Bước "tông môn duyệt" là
một công tắc ở tab Môn Đồ của trang Tông Môn — tắt nó thì người mới bái sư xong vào thẳng
Auto; mặc định là BẬT.

**Site đổi tên miền thì sửa ở tab Bảo Trì**, không phải sửa mã nguồn: ô「Tên Miền Game」lưu
vào `app_settings`, và /api/worker gửi kèm nó theo từng lần phát việc — mọi khôi lỗi, kể cả
trên máy nhà đạo hữu, dùng tên miền mới ngay ở vòng chạy kế mà không phải cài lại. Đổi xong
thì mọi tài khoản PHẢI dán lại cookie: cookie gắn theo tên miền nên không đi theo được.

Đây là bản web của [JarvisHH3D](../JarvisHH3D) (bản desktop). Hai sản phẩm chia nhau cùng
một mô hình nhiệm vụ — Mê Cung, Luyện Đan Đường, cùng những tuỳ chọn ấy.

> **Người dùng cuối đọc [HUONG-DAN.md](HUONG-DAN.md)** — hướng dẫn cày auto, viết cho
> người mới, không nhắc gì tới hạ tầng. File này thì dành cho người vận hành.

Web production có tên miền sở hữu riêng **`https://auto-hh3d.online`**; `www.auto-hh3d.online`
trỏ cùng backend. DNS do GoDaddy quản lý (`A @ → 158.180.59.36`, `CNAME www → @`), còn Caddy trên
OCI tự cấp/renew TLS. `158.180.59.36.sslip.io` vẫn được giữ làm lối fallback vận hành, không phải
địa chỉ công khai chính.

`auto-hh3d.vercel.app` đã chính thức đóng. Deployment ấy chỉ còn phục vụ trang `410 Gone` theo
prototype trong `docs/prototypes/`, giải thích việc đổi tên miền và chuyển người dùng sau 8 giây
sang đúng path/query trên `auto-hh3d.online`. Mục **Tên Miền** nằm trên top menu và mở trang công khai
`/ten-mien`, nên khách, tài khoản chờ duyệt, thành viên và quản trị đều xem được. Trang này cố ý giữ giao diện ngắn gọn: mỗi tên miền chỉ hiện vai trò, trạng thái, địa chỉ và nút mở; không có khối giải thích chuyển tiếp/khuyến nghị riêng. Catalog này không còn nằm trong trang Tông Môn; worker, bộ cài và workflow không còn gọi hostname Vercel cũ.
Next.js 16 Proxy xử lý bia chỉ đường trước auth và routing trạm, nên trang đóng cửa vẫn hiện ngay cả khi database lỗi.

Google AdSense dùng publisher/client ID công khai của tài khoản, được quản lý tập trung trong
`src/lib/adsense/config.ts`; khóa Google dạng API không tham gia vào mã quảng cáo. Auto ads và meta
xác minh chỉ xuất hiện trên `auto-hh3d.online`/`www`, không xuất hiện trên localhost, preview hay
gương Vercel đã chết. Phiên quản trị chỉ giữ meta xác minh nhưng không tải script quảng cáo để giảm
nguy cơ bấm nhầm; `GOOGLE_ADSENSE_DISABLED=1` trong `/opt/jarvis/shared/.env` là nút dừng khẩn cấp.
Seller record tĩnh nằm ở `/ads.txt`. Trang `/quyen-rieng-tu` và liên kết ở footer đã được gỡ theo yêu cầu;
cần rà soát quy định công bố dữ liệu/cookie của nhà cung cấp trước khi tiếp tục phân phối quảng cáo.
Google AdSense vẫn quyết định thời điểm xét duyệt và thời điểm quảng cáo bắt đầu phân phối.

Adsterra dùng các tag công khai của publisher site `6090351`: banner 728×90, Native Banner, Popunder,
Social Bar và một Smartlink chỉ mở khi người dùng chủ động bấm. Endpoint miền tuỳ chỉnh/chống chặn
Adsterra trả mã cho Popunder và Smartlink; truy vấn ad unit `44` không trả placement nào, nên Social Bar
dùng tag tiêu chuẩn ở trang zone chứ không được mô tả sai là anti-adblock. Ứng dụng không tự dò extension,
không chặn chức năng khi quảng cáo bị chặn và không thêm bypass riêng. Cùng luật với AdSense, tag chỉ
mount trên production chính thức và không mount cho phiên quản trị; `/admin`, `/chat-frame`, các trang
đăng nhập/đăng ký/chờ duyệt, localhost, sslip và Vercel cũ đều ad-free.
`ADSTERRA_DISABLED=1` trong shared env dừng riêng mạng này mà không cần rollback. Giao diện không
hiện nhãn chữ “Quảng cáo” phía trên cụm tài trợ. Banner/Native bị chặn, lỗi hoặc không có inventory
sẽ tự thu sau 8 giây để không để lại khung trống; đây là xử lý hiển thị, không phải cơ chế vượt ad blocker.
Banner `728×90` cũng được mount trên mobile: nội dung giữ nguyên tỷ lệ nhưng được scale theo chiều rộng
khả dụng bằng `ResizeObserver`, vì vậy không sinh thanh cuộn ngang và tự nở lại khi xoay màn hình.
---

## 1. Kiến trúc — và vì sao lại thế

### Nút Start bấm ở web, browser chạy ở đâu?

Web **không bao giờ** tự mở browser trong một function — function của Vercel sống theo
request và bị cắt sau vài phút. Bấm Khai Đàn chỉ ghi một dòng `automation_jobs` trạng thái
`queued`; một *khôi lỗi* nhận việc rồi kể lại qua HTTPS. Vì ý định của người dùng nằm trong
**database** chứ không nằm trong tab trình duyệt, đóng tab chẳng ảnh hưởng gì. Tắt máy chỉ
làm gián đoạn nếu chính máy ấy đang nuôi khôi lỗi; khôi lỗi tông môn ở máy khác thì vẫn chạy.

Một lần Khai Đàn tạo **một ý định sống dai**, không phải một vé chạy đúng một vòng. Hết mỗi
vòng, server đọc cooldown sớm nhất, đặt `next_run_at`, đóng browser trong lúc nghỉ rồi tự đưa
cùng job trở lại hàng chờ. Riêng khi kế hoạch vẫn còn nhiệm vụ ngày chưa được trang xác nhận đủ
lượt, vòng kế có sàn khoảng **10 phút**: một nhịp nội bộ ngắn như Mê Cung 60 giây không còn kéo
cả đàn quay nóng. Khi các nhiệm vụ ngày đã đủ, sàn ấy tự bỏ và cooldown thật lại quyết định như
trước. Chỉ Thu Đàn mới biến job thành trạng thái kết thúc. Worker đời cũ không gửi được cooldown
vẫn tương thích: server dùng 5 phút cho vòng thường, 30 phút cho vòng chỉ có lỗi.

Ngay trên tab **Auto** có thể thêm **Hẹn giờ quest** theo giờ Việt Nam `HH:MM:SS`. Lịch chỉ
gác đúng quest được chọn: trước mốc thì chưa chạy, từ mốc tới hết ngày quest trở lại flow/cooldown
bình thường. Một lịch áp cho cả twin VIP/thường của cùng quest. **Khai Đàn / Thu Đàn vẫn là công
tắc tổng**, và lịch không tự bật quest đang tắt. Với hub quest, sổ `daily_done` vẫn thắng: đủ chỉ
tiêu ngày rồi thì không chạy lại chỉ vì đồng hồ hẹn vẫn đang mở.

Mọi khôi lỗi đều là **một tiến trình `worker.mjs` sống dai** — khác nhau ở *ai nuôi nó* và
*chìa nó cầm*:

```
                      ┌──────────────── Vercel ────────────────┐
                      │  Next.js control plane                 │
   Khai Đàn ─────────►│  • đăng ký / duyệt / cấu hình          │
                      │  • ghi job vào DB, phát linh phù       │
                      │  • sổ điểm danh khôi lỗi (bảng workers)│
                      └───┬────────────────────────────┬───────┘
                          │ WORKER_TOKEN               │ linh phù (per-user)
              ┌───────────▼──────────┐     ┌───────────▼─────────────┐
              │ KHÔI LỖI TÔNG MÔN    │     │ KHÔI LỖI TÚC TRỰC       │
              │ VM Oracle Always Free│     │ máy của từng đạo hữu    │
              │ deploy/oracle/       │     │ cài 1 lệnh từ mục       │
              │ → job của MỌI người  │     │ Khôi Lỗi trên dashboard │
              └──────────┬───────────┘     │ → CHỈ job của chủ mình  │
                         │                 └───────────┬─────────────┘
                         └──────► Neon Postgres ◄──────┘
```

- **Khôi lỗi tông môn** — worker do người vận hành nuôi, cầm `WORKER_TOKEN` toàn cục, nhận job
  của mọi thành viên. Từ 12/08/2026 có **HAI** cái cùng hạng: `tong-mon-khoiloi` trên một VM
  Oracle Cloud Always Free (xem [deploy/oracle/README.md](deploy/oracle/README.md), gánh chính)
  và những cái trên GitHub Actions của **tài khoản khác** (tên ngẫu nhiên kiểu `cobalt-relay-4f2a`
  — xem luật đặt tên ở [deploy/github-actions.md](deploy/github-actions.md); kho gốc KHÔNG chạy khôi
  lỗi — xem [deploy/github-actions.md](deploy/github-actions.md) §4, cộng thêm). **Không có tầng phân công nào giữa chúng và đừng dựng**: `claimNextJob` là một
  UPDATE nguyên tử nên máy nào rảnh trước thì nhặt trước, còn người dùng chỉ chọn HẠNG khôi lỗi
  chứ không bao giờ chọn máy. Một VM chạy liên tục phục vụ được cả Mê Cung (phiên browser
  35 phút không đứt) lẫn Luyện Đan Đường — thứ mà Vercel Sandbox phù du (đã bỏ từ v0.11)
  không bao giờ làm nổi trên gói Hobby không có cron dày.
- **Khôi lỗi túc trực** — worker trên máy của chính đạo hữu, cài bằng MỘT lệnh phát ở mục
  Khôi Lỗi trên dashboard. Nó xác thực bằng **linh phù** riêng (token per-user, database chỉ
  giữ SHA-256) nên chỉ nhận và chỉ đụng được job của chủ mình — phát token toàn cục cho
  người dùng là trao quyền đọc cookie game của cả tông môn, nên điều đó không bao giờ xảy ra.
- **Sổ điểm danh** — mỗi lần worker hỏi việc (5 giây/lần) là một lần điểm danh vào bảng
  `workers`. Dashboard nhờ vậy nói thật *ngay lúc khai đàn* là có khôi lỗi trực hay không,
  thay vì để job chờ sáu phút rồi chết câm.

Hai worker cùng đủ điều kiện tranh một job thì Postgres phân xử bằng một câu UPDATE nguyên
tử — không bao giờ có hai khôi lỗi ôm cùng một lượt.

Mọi khôi lỗi nay dùng **Chromium**. Trang Tông Môn không còn lựa chọn trình duyệt thứ hai; worker
không tải, cài hay nhận cấu hình Obscura nữa. Trên GitHub Actions, workflow tải gói worker hiện hành
vào `RUNNER_TEMP`, cài Chromium từ chính `playwright-core` đi kèm gói rồi chạy tách khỏi source repo.
Từ 1.3.103, worker GitHub tự thu đàn khi thấy web sang bản khác và thoát mã 90; workflow coi đó là
kết thúc sạch rồi dispatch ngay lượt kế để tải runtime mới, thay vì phải chờ cron hoặc ép tay.

Khi cần ép toàn bộ khôi lỗi GitHub sang bản mới, dùng `force-github-khoiloi.bat`. Từ 1.3.93,
một station 404, repo đã mất hoặc PAT hỏng chỉ bị báo riêng; các repo còn truy cập được vẫn tiếp
tục nhận gói mới và được phát lại Actions. Chỉ khi không còn repo lành nào, hoặc preflight chung
như SSH/database hỏng, script mới dừng toàn bộ. Chi tiết ở [deploy/github-actions.md](deploy/github-actions.md) §9.

> ### Ghi chú về gói Hobby của Vercel
>
> Gói Hobby **chỉ cho cron một lần mỗi ngày**; `vercel --prod` từ chối thẳng biểu thức
> `* * * * *`:
>
> ```
> Error: Hobby accounts are limited to daily cron jobs.
> ```
>
> Đây chính là lý do kiến trúc worker-sống-dai thắng: worker tự hỏi việc mỗi 5 giây, không
> cần ai gõ cửa đánh thức. Cron chỉ còn là **lưới an toàn vệ sinh** — dọn job đang chạy mất
> nhịp tim, quét tin đàm đạo quá hạn — và những việc đó đã chạy tiện-đường mỗi lần có
> người mở dashboard rồi. `vercel.json` để cron ở `0 3 * * *` cho những ngày không ai mở.
> (Chính giới hạn cron này là một nửa lý do Vercel Sandbox bị bỏ ở v0.11; nửa kia là một
> microVM phù du không bao giờ ôm nổi phiên Mê Cung 35 phút.)

### Lưu config người dùng bằng gì?

**JSONB trong chính Postgres đó** (bảng `user_configs`), không dùng store thứ hai. Lý do,
theo thứ tự quan trọng:

- Hình thù config **thay đổi liên tục** — bản desktop đã đi tới quest-profile schema 44. Cột
  quan hệ sẽ thành một chuỗi migration bất tận; document thì co giãn tự nhiên.
- JSONB **vẫn truy vấn được** bằng SQL khi admin cần hỏi ("ai đang bật Mê Cung?") — thứ mà
  một blob store không cho.
- Một database = một chuỗi kết nối, một bản backup, một thứ phải vận hành.

Đã cân nhắc và loại: **Edge Config** (dành cho cờ toàn cục hiếm đổi, không phải dữ liệu
per-user ghi từ form), **Blob** (không truy vấn được), **KV/Redis** (thêm một store để đồng
bộ, đổi lấy tốc độ mà bài toán này không cần).

**Riêng tin đàm đạo thì ngược lại, và có lý do**: chúng nằm ở **MongoDB** (`chat_messages`,
`chat_typing`) chứ không ở Postgres — dòng chảy tần suất cao, tự hết hạn theo ngày, không
JOIN với ai, nên nhét chung là bắt bản backup của danh tính gánh cả nghìn câu "hôm nay cày
chưa". Từ 02/08 tới 08/08/2026 kho ấy là Upstash Redis; xem [CHANGELOG](CHANGELOG.md) mục
0.40.0 để biết vì sao đổi sang Mongo. Cách dựng kho: [deploy/mongodb.md](deploy/mongodb.md).

Từ 1.3.107, `direct_messages` ở cùng MongoDB phục vụ **tin nhắn riêng theo từng cặp**. Cụm giao
tiếp nổi ở góc phải có ba tab: Sảnh chung dùng nguyên `/api/chat`, Trò chuyện dùng endpoint
session-only `/api/direct-messages`, và Thành viên lấy danh bạ active đã lược bỏ email/dữ liệu
quản trị. Presence do người dùng chọn nằm ở Postgres (`presence_status`), còn nhịp tab đang mở
nằm ở `presence_seen_at`; server chỉ coi online/busy là thật trong 90 giây sau nhịp cuối.
Box Sảnh chung chỉ bám đáy khi người đọc còn ở gần tin mới nhất. Cuộn lên đọc lịch sử sẽ giữ
nguyên vị trí; tin mới vẫn tăng huy hiệu đỏ trên icon **Phòng chat** và chỉ được đánh dấu đã đọc
khi người dùng trở lại cuối sảnh.

Trang **Hồ Sơ** cũng có đổi mật khẩu tự phục vụ. Server kiểm mật khẩu hiện tại rồi cập nhật bằng
điều kiện `password_hash = hash_cũ`; hai tab đổi cùng lúc vì thế không thể âm thầm ghi đè nhau.

Tin **reply** giữ id của message gốc. Khung trích dẫn trong bong bóng là một nút điều hướng:
bấm vào thì client nới cửa sổ/lật page cũ nếu cần, cuộn tới message gốc trong chính vùng chat
và chớp nhẹ target. Vì lật tuần tự từ page hiện tại tới target, timeline không bị ghép hai đoạn
rời nhau chỉ để thực hiện cú nhảy.

**Còn BYTES của file đính kèm thì không nằm ở database nào cả** — chúng ở **OCI Object
Storage** (bucket `jarvis-media`), và Mongo chỉ giữ URL. Kho media là thứ duy nhất trong hệ
thống có nhu cầu phục vụ tải xuống công khai với dung lượng lớn, tức đúng thứ mà cả Postgres
lẫn Mongo đều làm dở. Chọn OCI vì tông môn **đã** có tài khoản ấy để nuôi khôi lỗi, nên gộp về
một nhà bớt được một nhà cung cấp phải canh hạn mức. Từ 02/08 tới 08/08/2026 kho ấy là Vercel
Blob; xem mục 0.41.0 và [deploy/oracle/README.md](deploy/oracle/README.md).

Điểm tinh tế: config được **validate hai chiều** bằng Zod — cả lúc ghi lẫn lúc đọc. Một
document viết bởi bản deploy cũ vẫn trở về đúng hình thù hôm nay với default được điền đủ.
Đó là bản JSONB của một migration.

### Tấm nền của từng trang

**Ảnh nằm ở OCI** dưới tiền tố `backdrops/`, **phép gán nằm ở `app_settings`** (nhánh
`appearance`), và **luật CSS do layout gốc dựng ra ở mỗi lượt vẽ trang**. Trưởng môn tải ảnh và
chọn trang ở tab **Giao Diện** của trang Tông Môn — không phải sửa mã, không phải deploy.

Thang rơi có ba nấc, và mỗi nấc có lý do tồn tại:

| Nấc | Ở đâu | Khi nào dùng |
|---|---|---|
| Nền riêng của trang | `appearance.pageBackdrops[<mã trang>]` | Trang ấy đã được chọn ảnh |
| Nền mặc định | `appearance.defaultBackdrop` | Trang chủ, và mọi trang chưa chọn |
| Nền cứu hộ | `public/backdrop.png` trong repo | Tàng khố chưa mở, chưa ai đặt mặc định, hoặc URL đã lưu không qua nổi phép làm sạch |

Nấc cuối cố ý ở lại trong repo: một tông môn thiếu nền riêng thì vẫn đẹp, một tông môn chỉ còn
màu đen trơn thì không.

**Trang tự khai mình là ai** bằng `data-backdrop="<mã>"` trên `<main>`, rồi
`body:has([data-backdrop="…"]) .backdrop` đổi ảnh. Trông vòng vo, nhưng đó là đường duy nhất
còn lại: layout gốc **không biết** nó đang dựng đường dẫn nào, và đường "proxy gắn đường dẫn
vào header rồi layout đọc ra" đã được thử và đo là **không chạy trên Next 16.2** (xem chú thích
trong `components/MaintenanceGate.tsx`).

Sổ trang, phép làm sạch URL và phép dựng CSS nằm ở
[`src/lib/validation/backdrops.ts`](src/lib/validation/backdrops.ts) — tệp thuần, không import
gì, vì tab Giao Diện là component client. URL đi từ `app_settings` **thẳng vào một thẻ
`<style>`**, nên phép làm sạch ở đó là một ranh giới tin cậy thật: nó dùng danh sách TRẮNG
(đường dẫn cùng gốc, hoặc `https://` của kho), không phải lọc ký tự xấu.
`npm run verify:backdrops` đóng đinh 15 ngả thoát ra — kể cả `//example.com/a.png`, thứ từng
lọt qua bản đầu.

### Vai và quyền lưu ở đâu?

**Bốn bảng quan hệ**, đúng hình dạng RBAC sách vở, vì đây là loại dữ liệu ngược hẳn với config:
ít, ổn định, và cần JOIN.

| Bảng | Giữ gì | Ai là gốc |
|---|---|---|
| `roles` | Danh mục vai: mã, nhãn, thứ tự thang vai | Bản sao của code |
| `permissions` | Danh mục quyền: mã, nhãn | Bản sao của code |
| `role_permissions` | Vai nào mở được việc gì | Bản sao của code |
| `user_roles` | **Ai mang vai nào** — khoá chính ghép `(user_id, role_code)` | **Database là gốc** |

Một đạo hữu giữ được nhiều vai cùng lúc, và đó là lý do `user_roles` tồn tại: quan hệ nhiều–
nhiều thì phải là một bảng, không phải một cột mảng. Không mang vai nào = môn đồ thường.

**Ma trận chạy thì vẫn ở code** ([`src/lib/auth/permissions.ts`](src/lib/auth/permissions.ts)),
và ba bảng danh mục chỉ là bản sao. Hai lý do, cả hai đều đã cân:

- `isAdminUser` được hỏi ở **mọi request có phiên**. Một lượt đi database cho mỗi phép hỏi ấy
  là trả giá thật cho một bảng mà cả năm mới đổi một lần.
- Ma trận là **hàm thuần**, nên `npm run verify:permissions` đóng đinh được từng ô mà không cần
  dựng gì cả. Dời gốc xuống database là vứt luôn tính chất ấy.

Cái giá của bản sao là nó lệch được. `npm run verify:roles` so **từng dòng** ba bảng danh mục
với hằng số trong code và đỏ khi lệch — nên "thêm quyền mà quên viết migration" là một phép thử
hỏng ngay, không phải một bí ẩn sáu tháng sau. Cùng script ấy chạy trọn đường cấp/thu vai trên
database thật, vì đường ghi vai viết bằng SQL thô (một câu lệnh, để bốn phép ghi cùng sống hoặc
cùng chết — `neon-http` không có transaction tương tác) nên `tsc` không soát hộ tên cột nào.

> **Bảng `users` không còn cột vai nào.** `users.role` (enum `user|admin`) và `users.roles`
> (`text[]`) đã bị drop ở migration `0014` sau khi `user_roles` cầm sự thật trọn một nhịp deploy.
>
> Thứ tự thu hồi **ngược** với thứ tự mở rộng, và nhầm chiều là hỏng thật:
>
> | | Thứ tự đúng | Vì sao |
> |---|---|---|
> | Thêm cột | migrate → deploy | bản code cũ chưa biết cột mới, không sao |
> | Bỏ cột | deploy → migrate | bản code cũ còn **ghi** vào cột ấy; drop sớm là mọi lượt sửa người văng lỗi cho tới khi deploy xong |
>
> `0014` mở đầu bằng một **chốt chặn** đếm số đạo hữu còn vai trong cột gương mà chưa có dòng
> nào trong `user_roles`, và `RAISE EXCEPTION` nếu còn ai — vì với những người ấy, cột sắp bị
> xoá là bản duy nhất còn giữ vai của họ.

### Cấu trúc mã nguồn

Phân tầng nghiêm ngặt, mỗi tầng chỉ nói chuyện với tầng ngay dưới:

```
src/
  app/            # Route + UI. Server Components đọc, Server Actions ghi.
    actions/      #   Ranh giới ghi — mọi action mở đầu bằng một guard.
    api/          #   Feed/SSE cho client, /api/worker cho khôi lỗi.
  components/     # UI dùng chung, không biết gì về database.
  lib/
    auth/         # Phiên đăng nhập, guard phân quyền, cửa vào của worker.
    db/           # Schema Drizzle + client. Nơi DUY NHẤT biết hình thù bảng.
    realtime/     # Kênh LISTEN/NOTIFY + contract SSE của Auto.
    services/     # Quy tắc nghiệp vụ. Nơi DUY NHẤT viết truy vấn.
    quest-engine/ # Bộ thông dịch nhiệm vụ — JS thuần, không biết gì về Next hay database.
```

#### Trạng thái Auto đi trực tiếp như thế nào

Job, log và sổ khôi lỗi vẫn lấy Postgres làm sự thật duy nhất. Migration `0007` chỉ gắn thêm
“chuông cửa”: transaction nào thay đổi dữ liệu nhìn thấy được sẽ `NOTIFY` scope của đúng user.
Route `/api/dashboard/stream` giữ một session `LISTEN` rồi đẩy snapshot qua SSE; nó không poll
database liên tục. Browser giữ cursor bằng event id, tự reconnect/tiếp tục từ dòng cuối và có
feed một-lần dự phòng nếu stream chập chờn. Vì đây là luồng server → browser một chiều nên SSE
đúng hình hơn WebSocket và không cần thêm một dịch vụ realtime thứ ba.

`LISTEN` phải đi qua kết nối unpooled nhưng vẫn đúng database của `DATABASE_URL`. Với Neon trên
Vercel, code dùng `PGHOST_UNPOOLED` và giữ nguyên path/credentials; hạ tầng khác có thể đặt rõ
`REALTIME_DATABASE_URL`. Đừng lấy mù `DATABASE_URL_UNPOOLED` nếu nó trỏ database mặc định khác.

#### Bộ thông dịch nhiệm vụ, và vì sao nó dùng chung với bản desktop

`quest-engine/` là bản JavaScript của `QuestEngine.cs` bên bản desktop, và nó đọc **cùng một
tệp hồ sơ** (`profile.json`, schema 84) mà bản desktop dùng. Đó là điểm mấu chốt: hồ sơ ấy
không phải cấu hình, nó là **tri thức về site** — mỗi selector trong đó là một buổi tối ngồi
xem trang thật, và vài cái là cả một đêm hỏng việc mới rút ra. Nếu web chép lại tri thức đó
thành mã riêng thì hai bản sẽ trôi khỏi nhau ngay lần site đổi marker đầu tiên, và người sửa
sẽ chỉ sửa được một bên.

Nên chia thế này:

- **Hồ sơ là dữ liệu.** Thêm nhiệm vụ = thêm dữ liệu, không thêm code.
- **Engine là bộ thông dịch.** 13 loại bước × 6 loại điều kiện, chấm hết.
- **`profile.mjs` là lớp dịch.** Web giữ form nhỏ và phẳng (bật/tắt, độ khó phòng, ngưỡng
  HP), lớp này đặt các lựa chọn ấy vào đúng `selectedValue` của hồ sơ. Một công tắc có thể
  bật hai định nghĩa cùng tên; sau khi đọc hạng tài khoản, engine chỉ lấy flow VIP hoặc
  Thường tương ứng.
- **Trình duyệt được TIÊM VÀO.** `runCycle` nhận `chromium` từ người gọi, nên `quest-engine/`
  không phụ thuộc Playwright và bundle của Next không kéo theo thư viện nó không dùng.
- **Vấn Đáp theo component 29/09.** Cả VIP và tài khoản thường dùng `#vdStart`, `#vdQuestion`, `#vdAnswers .vd-opt` và `#quiz-wrapper[data-state]`; nhãn A/B/C/D không còn làm lệch phép khớp đáp án.
- **Vấn Đáp dùng cùng danh sách tham khảo với PC.** Worker tải toàn bộ bảng cộng đồng về máy,
  cache 12 giờ rồi so câu/đáp án cục bộ. Parser chịu được thẻ có thuộc tính/thiếu đóng và thử
  tải lại một lần nếu nguồn tạm rỗng. Nó bỏ dấu, số thứ tự và ghi chú cuối, nhưng chỉ chấp nhận
  khi đúng một lựa chọn đang hiện khớp; nguồn mâu thuẫn hoặc câu lạ thì dừng để giữ lượt. Không
  có nhánh Gemini trên web.
- **Khoáng Mạch đếm hạn mức mua phù theo tài khoản.** Hai tab VIP/Thường có ô riêng để đặt
  tối đa 1–3 Linh Quang Phù mỗi ngày (mặc định 1). Mỗi lần mua được ghi vào sổ ngày của đàn,
  nên đổi khôi lỗi giữa các vòng không làm bộ đếm quay lại từ đầu.
- **Hoang Vực đọc lượt từ trạng thái máy của trang, không dò câu chữ hay đoán theo nút.** Từ
  26/09/2026, trang tách nhãn/số thành `.ra-label` và `.ra-count`, còn số thật nằm ở
  `.remaining-attacks[data-count]`. Lượt 1–4 được xác nhận bằng đồng hồ có `.is-visible`; lượt
  thứ năm được xác nhận bằng `data-count="0"`, vì lúc đó trang có thể hiện lại nút Khiêu Chiến.
  Hai flow VIP/thường dùng chung luật này và cùng chốt sổ ngày ngay sau đòn cuối.
- **Ba quest tài khoản thường theo component mới ngày 29/09/2026.** Điểm Danh dùng lịch
  `#ddPage/#ddGrid`, nút `#ddStamp` và `.is-claimed`; Phúc Lợi Đường dùng
  `.pl-chest[data-state]`, `#plDayCount`, `.pl-chest__timer` cùng mốc tháng `.pl-mile[data-state]`;
  Thí Luyện Tông Môn dùng `#tlPage[data-state]`, `#tlScroll`, `#tlLeft` và `#tlClock`. Các flow
  không còn đọc `#checkInButton`, `#countdown-timer`, `#chestImage` hay `#chest-N`.
- **Nhiệm vụ ngày đã đủ lượt thì thôi mở lại.** Mỗi đàn giữ một *sổ đủ lượt hôm nay*
  (`automation_jobs.daily_done`, ngày theo giờ Việt Nam): vòng nào thấy một trong chín nhiệm
  vụ ngày tự báo hết lượt thì vòng sau không mở trang ấy nữa, và khi cả kế hoạch đã đủ lượt
  thì vòng ấy không mở trình duyệt luôn mà ngủ tới sau mốc sang ngày. Phạm vi khai rõ trong
  `quest-engine/dailyQuota.mjs` — Mê Cung và Luyện Đan Đường cố ý đứng ngoài. Sổ nằm trên
  JOB nên **Thu Đàn rồi Khai Đàn lại là xoá sạch**, và vòng 1 của lần khai mới luôn kiểm đủ.

Lưới hồi quy chạy trên Chromium thật, trước một trang thật:

```bash
npm run smoke
npm run verify:hoang-vuc-daily-cap
npm run verify:free-quest-components
npm run verify:profile
npm run verify:daily-quota   # chạm database thật, tự dọn theo tiền tố __quota_
```

Mỗi ca trong đó là một chuyện đã xảy ra một lần rồi — nút BẮT ĐẦU không chịu đứng yên nên
click thường chết, một selector vắng mặt rơi về quét cả trang rồi khớp nhầm chỉ số, một option
đổi giữa lượt mà script vẫn chạy giá trị cũ. Ba lỗi port đầu tiên đều do lưới này bắt, trong
đó có một lỗi làm **toàn bộ tường thuật câm lặng mà không có một dòng lỗi nào**: Playwright
bản .NET tự gọi một chuỗi hình dạng `() => {…}`, bản JavaScript thì trả `undefined`.

Quy tắc giữ cho nó sạch khi lớn lên:

1. **Trang không tự truy vấn.** Trang gọi service. Muốn thêm luật thành viên thì mở
   `services/users.ts`, không phải đi lục mười cái page.
2. **Cookie nói *ai đang hỏi*, database nói *họ được làm gì*.** `proxy.ts` chỉ kiểm tra "có
   cookie không" (rẻ, chạy mọi request); `lib/auth/guards.ts` mới đọc lại dòng user thật.
   Nhờ vậy admin đình quyền ai đó thì hiệu lực ngay ở request kế tiếp, không phải chờ hết
   hạn cookie.
3. **Server action nào cũng tự kiểm tra lại quyền.** Form có thể bị giả mạo; guard thì không
   bỏ qua được.

Thêm một nhiệm vụ mới về sau = ghi nó ra bằng dữ liệu trong hồ sơ (làm ở bản desktop, nơi có
trình ghi flow), xuất lại `profile.json`, rồi thêm một nhánh vào `configSchema`, một
`<fieldset>` trong `ConfigForm`, và vài dòng trong `profile.mjs`. Không đụng tới engine, auth,
admin hay job lifecycle — và không viết một dòng selector nào lần thứ hai.

---

## 2. Dựng trên Vercel — từng bước

### Bước 1 — Database (Neon Postgres)

1. Vercel Dashboard → chọn project → tab **Storage** → **Create Database** → **Neon**
   (Serverless Postgres, có gói miễn phí).
2. Chọn region gần người dùng — `Singapore` cho Việt Nam.
3. Bấm **Connect** để gắn vào project. Vercel tự thêm `DATABASE_URL` vào biến môi trường của
   cả ba môi trường (Production/Preview/Development).

> Cách khác qua CLI: `vercel integration add neon`

### Bước 2 — Biến môi trường

Vercel → Project → **Settings** → **Environment Variables**. Thêm các biến (`DATABASE_URL`
đã có sẵn từ bước 1):

| Biến | Giá trị | Dùng để làm gì |
|---|---|---|
| `AUTH_SECRET` | 32 byte ngẫu nhiên | Ký JWT phiên đăng nhập |
| `ENCRYPTION_KEY` | **đúng** 32 byte (64 hex) | Mã hoá cookie game trong database |
| `WORKER_TOKEN` | 32 byte ngẫu nhiên | Bí mật chia sẻ để khôi lỗi gọi `/api/worker` |
| `REALTIME_DATABASE_URL` | Tuỳ chọn | URL unpooled tới **cùng database**; Neon thường để trống được |

Sinh chuỗi ngẫu nhiên:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

> `WORKER_TOKEN` là thứ duy nhất đứng giữa Internet và quyền đọc cookie game của mọi thành
> viên. Giữ như giữ mật khẩu; đổi nó là cắt ngay một khôi lỗi bị lộ.
>
> `ENCRYPTION_KEY` thì **mất là mất luôn**: cookie đã lưu sẽ không giải mã được nữa và mọi
> người phải dán lại. Hãy coi nó như bí mật vĩnh viễn của deployment — sao lưu chỗ an toàn,
> đừng đổi trừ khi thật sự cần.

### Cookie game được bảo vệ thế nào

Cookie đăng nhập game là chìa khoá vào tài khoản thật của một người, nên nó không nằm
plaintext ở đâu cả:

- **Trong database:** mã hoá **AES-256-GCM**, mỗi lần lưu một IV mới, khoá lấy từ
  `ENCRYPTION_KEY`. Quyền đọc database do đó **không** đồng nghĩa với quyền dùng — chìa nằm
  ở biến môi trường. GCM là AEAD nên một ciphertext bị sửa sẽ báo lỗi thay vì âm thầm giải
  ra rác.
- **Về phía trình duyệt:** không bao giờ. Trang cấu hình chỉ hiện "đã có / chưa có" và một ô
  để *thay thế*; để trống ô đó khi lưu thì cookie cũ giữ nguyên. Một bí mật đã mã hoá mà vẫn
  render vào HTML mỗi lần mở trang thì coi như chưa mã hoá.
- **Trong lịch sử job:** snapshot cấu hình cũng giữ cookie ở dạng đã mã hoá — bảng jobs sống
  lâu hơn bảng config rất nhiều.
- **Giải mã đúng một lần:** tại `/api/worker` khi khôi lỗi đã xác thực bằng `WORKER_TOKEN`,
  rồi đi tiếp trên HTTPS tới máy sắp dùng chính cookie đó.

Giá trị ghi từ trước khi có mã hoá vẫn đọc được bình thường và sẽ tự vào phong bì ở lần lưu
kế tiếp — không cần downtime, không cần script migration.

### Bước 2b — Khôi lỗi tông môn (VM Oracle Always Free)

Worker mà tông môn nuôi cho mọi thành viên. Toàn bộ hướng dẫn — chọn shape/OS, tạo VM,
`setup.sh` một lệnh, vận hành, cập nhật — nằm ở [deploy/oracle/README.md](deploy/oracle/README.md).

Tóm tắt: VM.Standard.A1.Flex (Ampere ARM, gói Always Free) + Ubuntu 24.04 aarch64, rồi:

```bash
WEB_URL='https://158.180.59.36.sslip.io' WORKER_TOKEN='<token của backend>' sudo -E bash setup.sh
```

Script tải **gói khôi lỗi** từ chính web (`/linh-su/goi-linh-su.tgz` — đóng lại ở mỗi deploy
từ đúng engine đang chạy), dựng systemd service, và từ đó "cập nhật" nghĩa là chạy lại đúng
một lệnh ấy. Bộ cài còn ghi `WORKER_FALLBACK_URL=https://auto-hh3d.online`; đường cứu hộ
chỉ mở khi cổng chính lỗi, không gánh nhịp poll thường. Tên miền chính thức này được worker
cache DNS dương đúng **24 giờ**; lookup lỗi không được cache và sẽ thử lại ở lượt kế.

### Bước 3 — Deploy

Trước khi bấm deploy, soát lại biến môi trường **Production**. `vercel env ls production`
phải có đủ:

| Biến | Ghi chú |
| --- | --- |
| `DATABASE_URL` | ⚠️ đọc kỹ cảnh báo ngay dưới |
| `AUTH_SECRET`, `ENCRYPTION_KEY`, `WORKER_TOKEN` | ba bí mật, mỗi cái 32 byte |
| `WEB_URL` | `https://<app>.vercel.app`, kèm scheme |
| `CRON_SECRET` | nếu dùng cron ngoài |

(`SANDBOX_ENABLED` và `AGENT_BROWSER_SNAPSHOT_ID` là di sản của đường sandbox — từ v0.11
không còn ai đọc, xoá được.)

> **Bẫy `DATABASE_URL`.** Integration Neon của Vercel tự tạo biến này trỏ vào database **mặc
> định** của project (`neondb`) — không phải database `jarvis` mà Jarvis dùng. Nếu để nguyên:
>
> - `npm run db:migrate` ở Bước 4 sẽ tạo bảng trong **nhầm database**, và bạn có một bộ bảng
>   rác không ai đọc tới;
> - app chạy lên vẫn đăng nhập được — bằng dữ liệu của database sai — nên lỗi này **không tự
>   lộ ra**, nó chỉ khiến bạn ngồi tự hỏi sao mật khẩu vừa đặt lại không đúng.
>
> Ghi đè bằng chính chuỗi trong `.env` (đã qua `scripts/switchDb.mjs`):
>
> ```bash
> vercel env rm DATABASE_URL production --yes
> printf '%s' "$DATABASE_URL" | vercel env add DATABASE_URL production
> ```
>
> Muốn biết chắc mình đang nói chuyện với database nào, hỏi thẳng nó:
>
> ```bash
> node --input-type=module --env-file=.env \
>   -e "import{neon}from'@neondatabase/serverless';
>       console.log((await neon(process.env.DATABASE_URL)\`select current_database() db\`)[0])"
> ```

Rồi deploy:

```bash
npm i -g vercel
vercel link          # gắn thư mục này với project trên Vercel
vercel --prod
```

Đổi biến môi trường **không** tự áp vào bản đang chạy — phải deploy lại thì function mới đọc
được giá trị mới.

> **`vercel --prod` là đường DUY NHẤT ở dự án này — push lên `master` KHÔNG tự deploy.**
> Git integration có nối, nhưng Vercel chặn thẳng mọi bản dựng đến từ git với lý do rất cụ thể:
>
> ```
> The deployment was blocked because the commit email <…> could not be
> matched to a GitHub account.
> ```
>
> **Và nó chặn cả `vercel --prod`**, vì CLI đính kèm metadata git của commit đang đứng — nên
> deployment tạo được, hiện `UNKNOWN`, rồi nằm im: không có một dòng nhật ký build nào, vì bản
> dựng chưa từng khởi động. Đừng đi tìm lỗi trong mã lúc ấy; chỗ hỏng nằm ở danh tính commit.
>
> **Đổi email commit KHÔNG gỡ được.** Đã thử hai địa chỉ — kể cả
> `60702632+liquid8796@users.noreply.github.com`, thứ mà GitHub cấp riêng cho chính tài khoản chủ
> repo nên không thể "không khớp" — và cả hai vẫn bị chặn y nguyên. Đừng đi lại đường ấy.
>
> **Thuốc là deploy từ một bản xuất KHÔNG có `.git`.** Không có `.git` thì CLI không có metadata
> commit để đính, không có gì cho Vercel đối chiếu, nên không còn gì để chặn:
>
> ```bash
> STAGE=$(mktemp -d)
> git archive HEAD | (cd "$STAGE" && tar -x)   # đúng cây của commit đang đứng, không kèm .git
> mkdir -p "$STAGE/.vercel" && cp .vercel/project.json "$STAGE/.vercel/"
> (cd "$STAGE" && vercel --prod --yes)
> ```
>
> `.vercel/project.json` phải chép theo, nếu không CLI không biết đây là project nào. Và `STAGE`
> phải nằm NGOÀI cây repo — git dò ngược lên thư mục cha, đặt bên trong là nó tìm thấy `.git`
> của repo mẹ và ta quay lại vạch xuất phát.
>
> Dấu hiệu nhận ra đã đi đúng: log hiện `Uploading (…KB)` rồi `Building…`. Còn khi bị chặn thì
> tuyệt nhiên không có dòng `Uploading` nào — deployment sinh ra rỗng và chết lặng ở đó.

### Bước 4 — Tạo bảng và trưởng môn đầu tiên

Chạy **từ máy của bạn**, trỏ vào database production:

```bash
# Lấy biến môi trường production về máy
vercel env pull .env

# Tạo bảng
npm run db:migrate

# Tạo tài khoản trưởng môn — đặt ADMIN_PASSWORD trong .env trước
npm run db:seed
```

`db:seed` là idempotent và **cố ý không đổi mật khẩu** nếu tài khoản đã tồn tại — một lệnh
lỡ tay không được phép reset chìa khoá hệ thống đang chạy.

Đăng nhập bằng tài khoản đó rồi **đổi mật khẩu ngay**.

### Bước 5 — Khôi lỗi túc trực của từng đạo hữu (không bắt buộc)

Trước hết: **hầu hết mọi người không cần bước này.** Khôi lỗi tông môn trên VM trực sẵn cho
cả tông môn, nên mục Khôi Lỗi nói thẳng "đạo hữu không cần cài gì cả" khi nó đang online.
Phần dưới là lối rẽ cho ai muốn lượt chạy đi từ chính máy mình (IP dân cư, không xếp hàng
chung).

Với người rẽ vào lối ấy: **không cần cài sẵn bất cứ thứ gì** — không Node.js, không npm,
không quyền quản trị, và **không phải gõ lệnh**. Bấm "Tạo bộ cài" → tải `cai-linh-su.cmd` →
bấm đúp. Tệp được dựng ngay trong trình duyệt bằng Blob (linh phù đã nằm sẵn ở client), nên
bí mật không đi qua URL nào. Người dùng trên máy chủ/SSH vẫn có lệnh dán, thu sau một dòng
"hoặc cài bằng dòng lệnh".

Cơ chế, và vì sao từng mảnh lại như vậy:

- **Node "xách tay".** Script tải bản Node chính thức về ngay trong thư mục cài và chỉ dùng
  bản đó, thay vì đòi người dùng cài Node (hay tự cài qua winget/apt). Ngoài chuyện bỏ được
  một rào cản, nó còn xoá luôn một lớp lỗi: khôi lỗi tự chạy lúc đăng nhập, mà PATH lúc ấy
  không giống PATH trong cửa sổ đang mở — một `node` tìm qua PATH là lỗi "chạy tay thì được,
  tự khởi động thì không" kinh điển. Bản tải về được **đối chiếu SHA-256** với
  `SHASUMS256.txt` của nodejs.org: ta sắp chạy thứ này như một runtime, không tin suông.
- **playwright-core đi theo gói**, không qua npm — thuần JS, không phụ thuộc gì, nén còn
  ~3MB. Nhờ vậy trình tải Chromium chính là `cli.js` của bản đang chạy, nên lỗi
  "Executable doesn't exist" (CLI lệch phiên bản đặt sẵn revision khác) **bất khả thi về mặt
  cấu trúc**, chứ không chỉ được canh chừng bằng kỷ luật.
- **Linh phù chỉ hiện một lần** lúc phát — database giữ SHA-256, không giữ bản rõ. Quên thì
  phát lại (cái cũ tự hết hiệu lực).
- Khôi lỗi cài kiểu này **chỉ nhận job của chủ linh phù** — điều kiện nằm ngay trong câu SQL
  claim, không phải phép lịch sự.
- Gói cài (`/linh-su/goi-linh-su.tgz`) được `scripts/buildWorkerBundle.mjs` đóng ở mỗi
  deploy từ đúng engine đang chạy — không tồn tại "bản dành cho người cài" nào để lệch.
- Cài lại = cập nhật, và **giữ nguyên WORKER_ID** đã có, để mục Khôi Lỗi không tích dần xác
  khôi lỗi "vắng mặt" sau mỗi lần nâng cấp. Gỡ bằng `uninstall.ps1`/`uninstall.sh` trong thư
  mục cài: xoá thư mục, cắt đường tự khởi động, hạ cả vòng nuôi lẫn worker.

> Khôi lỗi cài trước **v0.19.0** nên cài đè một lần: bản trước v0.18 nhận thêm kho Vấn Đáp, mọi
> bản cũ nhận heartbeat Thu Đàn 5 giây. Không cần gỡ trước hay phát linh phù mới. Muốn đổi
> nguồn Vấn Đáp, đặt `QUIZ_DIRECTORY_URL` trong môi trường worker rồi khởi động lại.

Dev muốn chạy worker thô từ repo thì vẫn được:

```bash
WEB_URL=https://158.180.59.36.sslip.io \
WORKER_FALLBACK_URL=https://auto-hh3d.online \
WORKER_TOKEN=<token> npm run worker
```

---

## 3. Chạy ở máy nhà

```bash
cp .env.example .env     # điền DATABASE_URL, AUTH_SECRET, WORKER_TOKEN, ADMIN_PASSWORD
npm install
npm run env:pull         # kéo MONGODB_URI, OCI_*, GIPHY_API_KEY từ Vercel về .env.local
npm run db:migrate
npm run db:seed
npm run dev              # http://localhost:3000

# cửa sổ khác:
WEB_URL=http://localhost:3000 WORKER_TOKEN=<...> npm run worker
```

> ### Hai tệp env, và vì sao `env:pull` đáng có một lệnh riêng
>
> `.env` là phần bạn tự điền và giữ lâu dài; `.env.local` là phần **kéo về từ Vercel** — kho
> đàm đạo (`MONGODB_URI`), tàng khố media (`OCI_*`) và tab GIF (`GIPHY_API_KEY`) đều sống ở
> đó vì chúng được cấp từ dashboard chứ không phải gõ tay. Khi hai tệp cùng khai một khoá,
> **`.env.local` thắng** — đúng luật của Next.js, và `scripts/loadEnv.mjs` đọc theo đúng thứ
> tự ấy nên `next dev` với mọi script `verify:*` luôn nhìn thấy cùng một cấu hình.
>
> Thiếu bước này thì hệ thống KHÔNG gãy — nó chỉ treo biển「chưa khai mở」ở sảnh đàm đạo, ô
> đính kèm và tab GIF, còn lại chạy bình thường. Đó là chủ ý (thiếu cấu hình là một trạng
> thái hợp lệ), nhưng nó cũng có nghĩa là một máy quên `env:pull` trông y hệt một máy đã cài
> đúng — nên nếu thấy sảnh báo chưa khai mở, hãy nghi lệnh này trước khi nghi kho.

## 3b. Chạy khôi lỗi ở đâu cho miễn phí

Khôi lỗi chỉ cần một chỗ chạy Node **liên tục** (và một Chromium). Xếp theo mức tôi thật sự
khuyên dùng:

### 1. Chính máy đang chạy bản desktop — khuyến nghị số một

Máy đó vốn đã bật, đã có Node, đã có Chromium của Playwright. Không tốn đồng nào, không
thêm tài khoản, không giới hạn giờ. Cho nó sống dai qua reboot:

```bash
npm i -g pm2
pm2 start scripts/worker.mjs --name jarvis-worker
pm2 save && pm2 startup
```

Nhược điểm duy nhất: máy tắt là automation dừng. Với một công cụ farm game cá nhân thì đó
hiếm khi là vấn đề thật.

### 2. Oracle Cloud Free Tier — máy chủ thật, miễn phí vĩnh viễn (đường chính thức)

Rộng rãi nhất trong các gói free: máy ảo ARM Ampere tới **4 vCPU / 24 GB RAM**, always-free
(không phải trial). Thừa sức nuôi Chromium. Đây chính là nơi khôi lỗi tông môn đang sống —
kit dựng hoàn chỉnh nằm ở [deploy/oracle/](deploy/oracle/README.md).

Lưu ý thực tế: đăng ký cần thẻ (không bị trừ tiền), và khu vực nào đông thì có lúc báo hết
capacity ARM — thử lại vào giờ khác hoặc đổi region.

### 3. Google Cloud Free Tier — `e2-micro` always-free

Một instance `e2-micro` miễn phí vĩnh viễn ở vài region của Mỹ. Đủ chạy worker, nhưng RAM
chỉ ~1 GB nên Chromium sẽ chật vật — hợp nếu chỉ chạy Luyện Đan Đường, hơi thiếu cho Mê Cung.

### 4. GitHub Actions — miễn phí, nhưng chạy theo phiên

Repo private có hạn mức phút miễn phí mỗi tháng; một workflow chạy tối đa **6 tiếng** một
lần. Cách dùng: đặt workflow `schedule` gọi `npm run worker` với một biến giới hạn thời gian
tự thoát, rồi nó tự khởi động lại ở nhịp sau. Được việc và thật sự miễn phí, đổi lại có
khoảng trống giữa các phiên và cron của Actions hay bị trễ vài phút.

Ở tab **Nuôi kho GitHub**, khi provision một account mới có thể chọn **chưa tạo repo chính**.
Jarvis vẫn giữ PAT + tên repo/WORKER_ID dự kiến và cho Ollama tạo/nuôi repo phụ, nhưng không tạo
primary repo, không cài secret và không dispatch workflow. Bỏ lựa chọn ấy ở lần sửa sau sẽ tạo
repo chính trên đúng station đang có, nên repo phụ không bị mất khỏi sổ. Provision mới cần classic
PAT có `repo`, `workflow`, `delete_repo`, `user`; scope `user` dùng để cập nhật profile pseudonymous
(name/bio/company/location) sau khi account được đăng ký. Avatar không đổi tự động vì GitHub PAT
không có API upload avatar; hệ thống báo warning thay vì dùng browser bypass.

Trong trang chi tiết station, bất kỳ repo phụ nào không đang chờ xoá đều có thể **Promote làm repo
chính**. Jarvis giữ nguyên toàn bộ lịch sử và source của dự án, chỉ chồng thêm/cập nhật đúng tệp
workflow + `WORKER_TOKEN`, chuẩn hoá nhánh chính về `main`, rồi đổi vai trò trong sổ. Runtime worker
được tải ở mỗi lượt Actions nên không còn cần chép `scripts/`, `src/`, package manifest hay README
vào repo. Sau promote, Ollama vẫn tiếp tục phát triển source cũ ngay trên repo chính; `.github/**`
thuộc hạ tầng, model không được sửa hoặc xoá. Nếu primary cũ có thật, nó trở thành repo phụ và
Actions bị tắt; nếu primary cũ đang hoãn thì không có repo giả nào được thêm. Cutover giữ khoá cho
cả danh tính cũ/mới và rollback trạng thái Actions nếu ghi sổ thất bại để tránh hai worker chạy cùng
`WORKER_ID`. Tạo mới, promote và phát hành cả đội dùng cùng một renderer workflow-only, nên cấu trúc
Actions không còn trôi giữa repo vừa tạo và năm repo đang trực.

Có thể chạy cùng flow ngoài UI bằng promote-github-primary.bat. Tệp BAT là portable: chép sang máy Windows bất kỳ, cung cấp khóa SSH OCI và chọn --station owner/repo-chinh, --repo repo-phu, --visibility keep|public|private. Script luôn chạy dry-run từ /opt/jarvis/ops-repo trước, rồi mới hỏi xác nhận; máy gọi không cần clone source, Node.js, npm hoặc quyền truy cập database. UI Promote có cùng lựa chọn visibility. Đổi visibility chỉ áp dụng cho repo được promote; repo chính cũ giữ nguyên quyền truy cập.

Khi một **tài khoản GitHub đã bị xoá/đình chỉ ngoài hệ thống**, nút **Xoá** ở Nuôi kho vẫn phải
gỡ được station local: form xóa gửi kèm ảnh chụp danh sách repo chính lúc user bấm để chống stale
confirmation; nếu PAT đã chết và GitHub public xác nhận account không còn tồn tại, service chuyển
sang local-only removal thay vì cố DELETE một repo không còn. Repo phụ không được nhận lệnh xóa.

### Những chỗ KHÔNG nên dùng

- **Render free** — web service tự ngủ sau ~15 phút không có request, mà worker thì không
  nhận request nào cả. Background worker của Render là gói trả phí.
- **Railway / Fly.io** — giờ chủ yếu là credit dùng thử rồi chuyển sang trả phí; kiểm tra
  hạn mức hiện hành trước khi tin là free.
- **Cloudflare Workers** — không chạy được Chromium (Browser Rendering là dịch vụ trả phí
  riêng).

> Hạn mức của các nhà cung cấp thay đổi liên tục — hãy kiểm tra lại trang giá trước khi
> chọn, đừng tin con số trong tài liệu này là vĩnh viễn.

### Cron miễn phí từ bên ngoài (tuỳ chọn, chỉ để vệ sinh)

`/api/cron` giờ chỉ quét dọn (job mồ côi, tin đàm đạo quá hạn) và việc đó đã chạy tiện-đường
mỗi lần có người mở dashboard. Muốn lưới an toàn dày hơn nhịp 1 lần/ngày của Vercel Hobby:
đặt `CRON_SECRET` rồi dùng một dịch vụ cron miễn phí (cron-job.org, EasyCron…) gọi
mỗi 5–15 phút:

```
GET https://<app>.vercel.app/api/cron
Authorization: Bearer <CRON_SECRET>
```

## 4. Vận hành

| Việc | Ở đâu |
|---|---|
| Duyệt người mới | `/admin` — hàng chờ luôn xếp lên đầu bảng |
| Tìm / lọc thành viên | `/admin` — ô tìm ghi vào URL nên chia sẻ và F5 đều giữ nguyên |
| Thêm / sửa / xoá | `/admin` |
| Cấu hình + Khai Đàn | `/dashboard` |

Vài lằn ranh an toàn đã cài sẵn: không thể xoá trưởng môn cuối cùng, không thể tự hạ quyền
hay tự khoá chính mình, và một lượt chạy mà khôi lỗi im lặng quá 3 phút sẽ tự kết thúc với
một dòng giải thích trung thực trong nhật ký.

### Chẩn đoán cú Giật câu bị lỗi

Chỉ cú click hook thất bại mới ghi `diagnostics/fishing/hook-0..3.json` và PNG cùng tên
trong thư mục chạy worker (repo hoặc gói máy nhà). Không tự tải các tệp này lên mạng.
JSON giữ tối đa 100 dòng actionability đã lọc: bỏ URL, HTML, chữ riêng tư và chi tiết lạ;
trạng thái nút, hộp bao và hit-test là bằng chứng chính. Ảnh chỉ cắt quanh nút, che chữ,
form, media và phần tử khác nên có thể gần như trống; đọc `screenshotNote` trước khi dùng.
Ảnh được bỏ qua khi có chữ CSS sinh thêm, ảnh nền URL, shadow DOM, hoặc trang đổi trong lúc chụp.
Chỉ mở PNG được trường `screenshot` trong JSON trỏ tới; slot bỏ qua ảnh có PNG rỗng.
Giới hạn dùng chung toàn tiến trình: 1 lần/phút, tối đa 800ms chờ bổ sung, 4 cặp tệp,
mỗi PNG không quá 96KB. Không xóa tệp khác; khởi động lại vẫn dùng 4 tên slot đó.
Một thao tác chẩn đoán bị treo sẽ chặn chẩn đoán mới cho tới khi nó kết thúc, không chặn
quest; lỗi đọc/chụp/ghi không đổi kết quả click và không thử click lại.
Kiểm thử offline: `npm run verify:fishing-click-diagnostics`.

## 5. Migration về sau

```bash
# sửa src/lib/db/schema.ts trước, rồi:
npm run db:generate      # sinh file SQL trong ./drizzle
npm run db:migrate       # áp lên database
```

File SQL sinh ra **được commit** — lịch sử schema nằm trong git, không phải trong đầu ai cả.

## 6. Lịch sử phát hành

Bản hiện tại: **1.3.98**.

Lịch sử nằm ở [CHANGELOG.md](CHANGELOG.md), tách riêng khỏi file này — hai tài liệu trả lời
hai câu hỏi khác nhau: README nói *hệ thống chạy thế nào*, changelog nói *vì sao nó thành ra
như thế*. Trộn chúng vào nhau thì phần hướng dẫn bị chôn dưới lịch sử, và lịch sử thì bị đọc
nhầm thành hướng dẫn.


### Kho Miner QRL

Gia chủ mở Kho GitHub → Miner → Tạo kho mới. Form hỗ trợ PAT, tên repo tự nhập hoặc tên qrl-miner tự động, Public/Private, giữ chỗ repo, sửa cấu hình đăng ký, phân trang và xóa theo cùng quy tắc tài khoản của kho Worker. Lịch Repository Visibility hiện có áp dụng cho cả hai loại.

Form tạo/sửa Miner có ví QRL nhận thưởng, pool mặc định `de.qrl.herominers.com:1166` và CPU tự động theo quota hoặc 1–256 luồng cố định. Ví được kiểm tra checksum; có thể để trống nếu cấu hình riêng trên máy chạy. Mỗi kho lưu cấu hình riêng và ghi vào `qrl-miner/settings.json` trong repo. Khi sửa, hệ thống lưu rồi đồng bộ repo; nếu GitHub tạm lỗi, dùng **Đồng bộ repo** để thử lại. Cấu hình có thể được đọc công khai khi repo Public; chỉ nhập địa chỉ ví công khai.

Repo Miner chứa bộ chạy trong thư mục qrl-miner cùng workflow QRL source checks. Workflow chỉ kiểm tra cú pháp và chạy kiểm thử cấu hình; không tải hoặc chạy XMRig. Các nút Kiểm thử mã, Bật CI và Tắt CI chỉ quản lý bước kiểm thử. Miner không tham gia Auto Scaling HH3D và không nhận WORKER_TOKEN của HH3D.

Để đào, dùng máy/VPS độc lập cho phép mining, có Node.js 22 trở lên và khoảng 2,3 GiB RAM cho RandomX fast mode. Sau khi clone repo:

    cd qrl-miner
    cp .env.example .env

Các giá trị trong `settings.json` được dùng mặc định; giá trị không trống trong `.env` hoặc môi trường chạy được ưu tiên. Sau khi đổi cấu hình trên web, pull mã và khởi động lại miner để áp dụng. Bộ chạy kiểm tra số luồng theo quota CPU của máy/container. Mặc định dùng de.qrl.herominers.com:1166, TLS và chế độ pool.

    node miner.mjs --print-config
    node miner.mjs

Các lệnh chạy trên máy/VPS, không chạy trong GitHub Actions. Bộ chạy tự tải XMRig chính thức và kiểm tra SHA-256; trạng thái cục bộ chỉ mở trên 127.0.0.1:18088. Xem README của repo Miner để cấu hình chạy nền hoặc dùng binary XMRig đã có. Việc xóa repo mã không dừng tiến trình miner trên máy riêng.
