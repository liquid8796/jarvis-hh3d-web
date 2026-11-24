# Khôi lỗi tông môn thứ hai — chạy trên GitHub Actions

Từ 12/08/2026 tông môn có **hai** khôi lỗi hạng tông môn, không phải một:

| | `tong-mon-khoiloi` | `github-khoiloi` |
|---|---|---|
| Ở đâu | VM Oracle Always Free, 4 vCPU/24GB | Runner của GitHub Actions, 4 nhân/16GB — trên TÀI KHOẢN KHÁC, không bao giờ ở kho gốc (§4) |
| Sống | 24/7, liền mạch hàng tuần | Từng lượt ~4,8 giờ, lịch 4 giờ/lần nối nhau |
| Ghế | 3 đàn × 4 tab | 2 đàn × 3 tab |
| Tài liệu | [oracle/README.md](oracle/README.md) | tệp này |
| Vai trò | gánh chính | cộng thêm |

Cả hai cầm `WORKER_TOKEN` toàn cục, nên **cùng hạng** dưới mắt hệ thống. VM vẫn là chỗ gánh
chính; bản trên Actions là phần cộng thêm, mất nó thì tông môn chậm lại chứ không đứng.

---

## 1. Tầng phân công: CÓ, từ 14/08/2026 — và nó ở đúng MỘT chỗ

> Mục này viết lại. Bản trước nói「KHÔNG có tầng phân công nào, đừng dựng nó」— đúng cho tới ngày
> tông môn còn hai khôi lỗi. Với bảy cái thì luật「ai hỏi trước lấy trước」xếp việc theo NHỊP HỎI
> chứ không theo SỨC CHỨA, nên nay đã có một tầng thật. Ghi lại đoạn cũ ở đây để phiên nào đọc
> phải bản trong lịch sử thì biết luật đã đổi, chứ không phải hai luật cùng sống.

Tầng ấy là `src/lib/services/dispatch.ts` — **một hàm THUẦN**, `pickDispatch`, có lưới kiểm
riêng (`npm run verify:dispatch`, 35 phép kiểm). Đừng dựng cái thứ hai ở đâu khác.

- **Vẫn là PULL.** Máy chủ không gọi được vào khôi lỗi (VM sau NAT, runner Actions không có địa
  chỉ bền). Khôi lỗi vẫn hỏi việc mỗi 5 giây; cái đổi là câu trả lời — nay là「tới lượt ngươi」
  hoặc「chưa」.
- **Luân phiên theo `workers.last_assigned_at`**: ai lâu chưa được giao nhất thì tới lượt. Khôi
  lỗi vừa lên ca (`null`) đứng ĐẦU hàng, nên thêm một máy là nó có việc ngay từ vòng kế.
- **Máy chủ biết trần ghế của từng máy** (`workers.max_jobs`, do chính tiến trình khai ở mỗi lượt
  gõ cửa) và đếm ghế đang bận, nên nó không giữ lượt cho một máy đã đầy.
- **Van chống đói**: đàn tới giờ mà nằm quá 20 giây thì thôi chờ lượt — ai đủ tư cách cũng nhận
  được. Nó cứu ca「tiến trình còn thở nhưng vòng hỏi việc kẹt」, thứ sổ điểm danh không phát hiện
  ra.
- `claimNextJob` **vẫn** kết bằng một câu UPDATE có điều kiện — Postgres vẫn là trọng tài cuối,
  không ai chạy đôi. Index `jobs_one_active_per_account` vẫn chặn hai đàn sống cùng một tài khoản.

**Số ghế giờ trở lại đúng nghĩa của nó: trần RAM của một cái máy, không phải núm dịch tải.** Từ
14/08/2026 mọi khôi lỗi đều `WORKER_MAX_JOBS=2` — VM, Actions, khôi lỗi trọ — và việc được trải
đều bằng luân phiên. Tổng mức song song của tông môn vẫn là tổng số ghế, nên thêm một máy là thêm
đúng 2 suất.

## 2. Người dùng KHÔNG chọn máy, chỉ chọn hạng

Ô「Giao đàn cho」có đúng ba lựa chọn: **tông môn / máy nhà / ai rảnh cũng được**. Không có, và
không được thêm, lựa chọn theo tên máy.

Luật nằm ở `workerPrefFilter` trong `services/jobs.ts`, và nó lọc theo **hạng**:

```ts
const forbidden: WorkerPref = scope.kind === "operator" ? "mine" : "sect";
```

Mọi tiến trình xác thực bằng `WORKER_TOKEN` toàn cục đều là `operator`, nên `tong-mon-khoiloi`
và `github-khoiloi` đứng ngang nhau — không có `worker_id` nào xuất hiện trong mệnh đề.

Đó là lý do thêm khôi lỗi thứ ba ngày mai **không phải sửa một dòng luật nào**. Hàng rào viết
theo TÊN thì mỗi lần thêm máy là một lần sửa luật, và mỗi lần sửa là một dịp để quên.

## 3. Thứ THẬT SỰ phải xây: pha rút lui

Runner bị giết cứng ở mốc **6 giờ**. `worker.mjs` vốn chạy `for(;;)` vô tận. Bị giết giữa một
ván Mê Cung 35 phút thì nhịp tim tắt, và `reapStaleJobs` kết liễu đàn ấy thành `failed` sau 3
phút — **mất trọn một vòng của một đạo hữu, đều đặn mỗi 6 tiếng**. Toàn bộ tính năng này sinh ra
để cái mốc ấy không bao giờ chạm vào một đàn đang chạy.

Hai biến, cả hai **mặc định `0` = vô hạn** nên VM và máy nhà giữ nguyên hành vi cũ từng byte:

| Biến | Ở workflow | Nghĩa |
|---|---|---|
| `WORKER_MAX_LIFETIME_MS` | 290 phút | Quá hạn thì THÔI NHẬN VIỆC MỚI — không chết ngay |
| `WORKER_DRAIN_TIMEOUT_MS` | 50 phút | Chờ tối đa bấy nhiêu cho đàn dở đi nốt vòng |

Ba con số phải giữ đúng quan hệ này, đừng vặn lẻ một cái:

```
290 (thôi nhận) + 50 (chờ thu) = 340  <  350 (timeout job)  <  360 (trần nền tảng)
lịch 4 giờ/lần   <   tuổi thọ ~4,8 giờ   →   lượt kế đã chờ sẵn khi lượt cũ thu đàn
```

- **Đừng hạ hạn chờ thu xuống dưới ~40 phút**: Mê Cung một ván ~35 phút, hạ xuống là tự tay
  làm đúng cái việc mà cơ chế này sinh ra để tránh.
- **Đừng để lịch thưa hơn tuổi thọ**: thưa hơn thì có khoảng hở không ai trực; dày hơn thì
  `concurrency` giữ đúng một lượt chạy + một lượt chờ, khoảng hở gần bằng 0.
- **`cancel-in-progress` phải là `false`**: huỷ lượt đang chạy nghĩa là cắt ngang đàn đang cày.

Hết hạn chờ mà còn đàn dở thì worker thoát với mã **khác 0** — có người sắp mất một vòng, chuyện
ấy phải hiện đỏ chứ không đáng lặng lẽ trôi qua.

## 4. KHO GỐC KHÔNG CHẠY KHÔI LỖI (13/08/2026)

Bản mẫu workflow sống ở **`deploy/github/linh-su.yml`**, tức NGOÀI `.github/workflows/`. Đó là
chỗ GitHub không bao giờ chạy, và đấy là toàn bộ mục đích.

Kho gốc `liquid8796/jarvis-hh3d-web` là kho **công khai giữ mã nguồn**, nên một workflow khôi lỗi
đặt ở đó kéo trọn ba rủi ro của §6 vào chính nó: `WORKER_TOKEN` — chìa TOÀN CỤC, mở cookie của
MỌI thành viên — nằm trong Secrets của nó; nhật ký Actions vĩnh viễn, ai cũng đọc, của một tiến
trình chuyên cầm cookie game đã giải mã; và một kho「cày game 24/7」mang luôn cả mã nguồn tông môn.
Ở một kho SINH RA, cái giá của ba thứ ấy là mất một kho dùng rồi bỏ. Ở kho gốc, cái giá là mất
kho gốc.

Nên khôi lỗi GitHub **chỉ sống trên các tài khoản khác**, trong kho do `github:new` dựng:
`newGithubKhoiloi.mjs` đọc bản mẫu rồi ghi vào `.github/workflows/linh-su.yml` **của kho ấy**,
thay `WORKER_ID`, `WEB_URL` và hai nhãn công khai của workflow/job; `WORKER_FALLBACK_URL` đi
nguyên từ bản mẫu và bị lưới phát hành bắt buộc phải còn. Từ 1.3.94, đây cũng là **tệp runtime duy
nhất Jarvis sở hữu trong repo**: workflow tải `/linh-su/goi-linh-su.tgz` vào `RUNNER_TEMP`, cài
Chromium bằng `playwright-core` trong gói rồi chạy worker ngoài cây source. Project code, package
manifest và README của repo không còn bị payload khôi lỗi ghi đè. Một bản mẫu, nhiều kho — bộ số
290/50/350/360 và cổng cứu hộ không có cơ hội trôi khỏi nhau.

Từ 1.3.95, phép vẽ workflow còn đòi **đúng hai** khai báo `WEB_URL` và **đúng hai** khai báo
`WORKER_FALLBACK_URL`: một cặp cho bước tải bundle vào `RUNNER_TEMP`, một cặp cho tiến trình worker.
Mất một dòng là lỗi preflight và không repo nào nhận một workflow chỉ hoạt động được nửa vòng.

Hàng rào này là **một tệp KHÔNG có mặt**, mà loại hàng rào ấy không tự giữ được mình: một cú
`git mv` ngược lại, hay một bản chép để「chạy thử một lượt rồi xoá」, dựng lại nó mà chẳng ai thấy.
Vì thế `npm run verify:github-removal` canh rằng **không workflow nào của kho gốc gọi
`scripts/worker.mjs`** — canh theo NỘI DUNG, nên đổi tên tệp không lách được. Hai ca đột biến đã
thử, cả hai làm script đỏ đúng chỗ: chép lại đúng `linh-su.yml`, và chép lại dưới tên khác.

### Cài đặt một kho dựng bằng TAY — một bước

`github:new` dán secret sẵn bằng `gh secret set`, nên đoạn này chỉ dùng khi dựng tay. Settings →
Secrets and variables → Actions → New repository secret, **ở kho ấy**:

```
WORKER_TOKEN    (đúng giá trị đang đặt trên Vercel)
```

Lấy giá trị: `vercel env pull .env --environment=production --yes` rồi đọc dòng `WORKER_TOKEN`.
**Không** dùng `npm run env:pull` — lệnh ấy kéo môi trường *development*, nơi `WORKER_TOKEN`,
`AUTH_SECRET` và `DATABASE_URL` đều không tồn tại.

Chạy thử: Actions → chọn workflow mang tên chủ đề riêng của kho → Run workflow, ở kho sinh ra chứ
không phải kho gốc.

**Dấu hiệu khoẻ:** mục Khôi Lỗi trên dashboard hiện HAI khôi lỗi tông môn đang trực. Thiếu
secret thì bước cuối dừng ngay với một dòng đỏ nói rõ, không chạy rỗng.

## 5. Chưa có bằng chứng — đọc trước khi tin

Hai đoạn mã dưới đây **chưa từng chạy trên Linux lần nào** tính tới 12/08/2026:

- **Đường SIGTERM.** Không kiểm được dưới máy phát triển: Node trên Windows không hỗ trợ
  SIGTERM, `kill` của MSYS giết thẳng tiến trình nên handler không chạy. Trên `ubuntu-latest`
  thì bình thường, nhưng đó là lý lẽ, không phải phép đo.
- **Pha thu đàn ở phút 290 với đàn đang chạy thật.** Đã kiểm với tuổi thọ 6 giây và 0 đàn —
  nó thôi nhận việc rồi thoát mã 0 đúng như thiết kế. Nhưng nhánh "còn đàn dở, chờ rồi thoát"
  chỉ mới đúng trên giấy.

Lượt chạy thật đầu tiên nên soi đúng phút 290 trong log.

## 6. Rủi ro đã biết và tông chủ đã chấp nhận

Ghi ra để người sau không tưởng là sơ suất — đây là một quyết định, đã cân nhắc ngày 12/08/2026:

- Repo **công khai**, nên **nhật ký Actions ai cũng đọc được, vĩnh viễn**. Việc của khôi lỗi là
  nhận cookie game đã giải mã; một stack trace in nhầm header là cookie của một đạo hữu nằm
  trên Internet không rút lại được.
- `WORKER_TOKEN` trong Secrets của repo công khai là chìa toàn cục — nó mở cookie của **mọi**
  thành viên, không phải một người.
- Chạy khôi lỗi cày game 24/7 trên Actions nằm ngoài phạm vi「dựng, kiểm thử, phát hành phần mềm
  của repo」trong chính sách sử dụng của GitHub. Rủi ro không phải hoá đơn mà là tài khoản.

Ai định mở rộng lối này — thêm trạm, tăng ghế — nên đọc lại ba dòng trên trước.

Từ 13/08/2026 ba rủi ro ấy chỉ còn đứng trên các kho **sinh ra**, không còn trên kho gốc: workflow
đã rời khỏi `.github/workflows/` của kho gốc — xem §4.

---

## 7. Nuôi kho cho khỏi bị tắt lịch — ĐÃ LÀM (12/08/2026)

GitHub **tắt lịch `schedule`** của một kho công khai sau **60 ngày không có hoạt động commit**.
Kho khôi lỗi thì gần như không ai đụng vào — nó chỉ chạy — nên cái mốc ấy sẽ tới, và khi tới thì
khôi lỗi im lặng ngừng lên ca mà không báo ai.

### Câu hỏi gác cổng, và câu trả lời

Bản phác trước đặt ra một câu phải hỏi TRƯỚC KHI XÂY: **commit tạo bằng `GITHUB_TOKEN` của chính
workflow có được tính là「repository activity」không?** Nếu CÓ thì mỗi kho tự nuôi mình bằng ba
dòng YAML, và cả hệ thống dưới đây biến mất.

Đã đi tìm ngày 12/08/2026. **Không xây được lối ấy**, vì ba điều:

- **Tài liệu GitHub không trả lời.** Nguyên văn tất cả những gì họ nói: *"In a public repository,
  scheduled workflows are automatically disabled when no repository activity has occurred in 60
  days."* Không định nghĩa「repository activity」, không nhắc `GITHUB_TOKEN` một chữ nào. Điều họ
  nói rõ về `GITHUB_TOKEN` là chuyện KHÁC — commit bằng nó không kích hoạt workflow mới — và suy
  từ câu ấy ra câu này là đúng cái bẫy bản phác đã cảnh báo.
- **Bản cài đặt phổ biến nhất của lối ấy đã bị GitHub GỠ.** `gautamkrishnar/keepalive-workflow` —
  action nuôi kho được dùng nhiều nhất, đúng cơ chế commit rác định kỳ — nay trả về trang
  *"repository has been disabled by GitHub Staff due to a terms of service violation"*. Chính tác
  giả, trong phần bình luận bài viết của mình, đã thừa nhận việc commit tự động **có thể vi phạm
  điều khoản**; và một người dùng báo lại rằng kho của họ bị tắt sau một năm dùng nó.
- **Công cụ còn sống thì đi đường khác.** `PhrozenByte/gh-workflow-immortality` không commit gì
  cả — nó gọi API bật lại workflow, và ghi rõ `GITHUB_TOKEN` **không đủ quyền** cho việc ấy, phải
  dùng PAT.

Vậy nên: đường「kho tự nuôi mình」vừa **không kiểm chứng được**, vừa là đúng cái hình dạng GitHub
đã ra tay một lần. Hệ thống PAT ở dưới được xây, nhưng xây theo hướng **để lại ít dấu chân nhất
có thể** — xem `KEEPALIVE_INTERVAL_DAYS`.

> Điều này KHÔNG mở rộng rủi ro đã ghi ở §6, nhưng nó xác nhận §6 không phải lo xa: GitHub có
> thật sự ra tay với những kho làm việc ngoài phạm vi「dựng, kiểm thử, phát hành」.

### Hình dạng đã làm

| Mảnh | Ở đâu |
|---|---|
| Sổ kho | `app_settings.githubStations` (`src/lib/services/settings.ts`) |
| Luật thuần + hằng số | `src/lib/validation/githubStations.ts` |
| Vòng nuôi | `src/lib/services/githubStations.ts` |
| Cửa admin | `src/app/actions/githubStations.ts` + `src/app/admin/GithubStationPanel.tsx` (tab **Kho GitHub**) |
| Quyền | `github_station.manage` — CHỈ Gia chủ (migration `0026`) |
| Lịch | `/api/cron`, đi nhờ cron `0 3 * * *` đã có — **chỉ chạy ở trạm đang hoạt động**, xem dưới |
| Kiểm chứng | `npm run verify:github-stations` — 24 nhóm ca, `fetch` giả, không cần database |

**Không cần `git`.** `PUT /repos/{owner}/{repo}/contents/{path}` tạo ra một **commit thật**, nên
cả việc này gọn trong một Vercel function — không clone, không thư mục tạm. Đây là chỗ dễ đi vòng
nhất nếu không biết.

**NGÓ mỗi ngày, GHI mỗi ~20 ngày.** Lượt ngó chỉ đọc trạng thái workflow (rẻ, không để lại dấu
vết), lượt ghi mới là thứ đếm với GitHub. Tách hai nhịp ấy giữ được cả hai điều tốt: biết kho
hỏng **ngay trong ngày**, mà chỉ ~18 commit rác một năm thay vì 365. 20 ngày cũng để lại **40
ngày dự phòng** trước mốc 60 — phải trượt liên tiếp hai lượt tới hạn thì lịch mới thật sự tắt.

Đó là luật heartbeat của **repo khôi lỗi chính**. Kho phần mềm đi kèm dùng runtime Ollama tại
`src/lib/services/companionNurture.ts`. Model tạo dự án và đề xuất các thay đổi source theo tiến
độ dự án; lỗi model được báo trong trạng thái kho, không chuyển sang template hay generator cũ.
Khi một repo phần mềm được promote thành primary, trace source được chuyển sang `primarySource` và
vẫn vào chính vòng này: source tiếp tục phát triển, nhưng `.github/**` bị khóa, repo chính không
được model xoá, Actions không bị tắt. Workflow khôi lỗi và source dự án vì thế sống chung mà không
giành quyền sở hữu tệp của nhau. `src/generated/revision-ledger.ts` của các kho cũ không còn là nội
dung được sinh định kỳ.

**Số kho phụ cấu hình được (10/09/2026).** `githubNurture.defaultCompanionCount` mặc định **3**,
cho phép `0..20`; `githubStations[].companionCountOverride` đặt riêng cho một trạm, `null` kế
thừa mặc định toàn cục. Runtime chỉ tạo phần còn thiếu. Tăng mục tiêu từ 2 lên 3 sẽ bổ sung một
kho; giảm mục tiêu giữ nguyên các repo đang có. Trạm đang tắt không được xử lý.

Model mặc định là `gemma4:31b-cloud`; model, context window và danh sách API key Ollama được
quản lý trong tab **Kho GitHub**. Các key được mã hoá khi lưu. Không có key dùng được hoặc
Ollama trả lỗi thì lượt chạy ghi lỗi để người vận hành sửa cấu hình, không tạo nội dung thay thế.

Runtime gọi cố định `https://ollama.com/api/chat`, dùng Bearer API key theo
[Ollama Cloud API](https://docs.ollama.com/cloud#cloud-api-access). Model mặc định có trang
[gemma4:31b-cloud](https://ollama.com/library/gemma4:31b-cloud); khi gọi API cloud, runtime dùng
tên `gemma4:31b` sau khi bỏ hậu tố `-cloud`. Thay model trong cấu hình khi cần.

**Web research.** Harness có `WebSearch` và `WebFetch` theo
[WebSearchTool.cs](../../jarvis-code/src/JarvisCode.Core/Tools/BuiltIn/WebSearchTool.cs) và
[WebFetchTool.cs](../../jarvis-code/src/JarvisCode.Core/Tools/BuiltIn/WebFetchTool.cs).
Mặc định bật, dùng SearXNG `https://jarvis-searxng.vercel.app`; chỉnh hoặc tắt trong **Admin →
Kho GitHub → Ollama**. SearXNG cần bật JSON. Search hỗ trợ lọc domain, khoảng thời gian và tối
đa 20 kết quả; Fetch chuyển nội dung trang công khai thành văn bản. Model cần hỗ trợ
[tool calling của Ollama](https://docs.ollama.com/capabilities/tool-calling).

Mỗi quyết định dùng tối đa 4 vòng nghiên cứu, 6 lời gọi; kết quả được đưa lại qua message `tool`
và tính vào context budget. Tài liệu web luôn là dữ liệu tham khảo, không phải chỉ dẫn được
phép ghi đè quyền hoặc ranh giới repo. Web host chỉ truy cập địa chỉ công khai, kiểm DNS và
redirect, không chuyển API key Ollama/PAT sang trang ngoài. Không có fallback tìm kiếm riêng
của Anthropic khi chạy Ollama.

**Endpoint trong tài liệu công khai.** README được sinh mới không còn ghi URL backend.
Để sửa README/About của các repo chính đã có, dùng `github:redact-public-endpoints` trên VM
cạnh database ứng dụng. Lệnh mặc định chỉ lập kế hoạch; `--apply` cập nhật README qua SHA và
About qua các trường `description`/`homepage` đã kiểm tra. Chỉ URL thuộc origin backend đã xác
định từ cấu hình/workflow hoặc mẫu README cũ được thay; liên kết khác và mô tả chức năng giữ
nguyên. Lệnh này không phát hành source, sửa workflow hay viết lại lịch sử Git.

```bash
npm run github:redact-public-endpoints -- --dry-run
npm run github:redact-public-endpoints -- --apply
# Giới hạn vào một repo đã đăng ký nếu cần:
npm run github:redact-public-endpoints -- --repo owner/repo --dry-run
```

Model chọn `nextDecisionAt` cho cập nhật source từ **5 phút đến 24 giờ**. Repo chính có source và repo phụ dùng chung hàng đợi theo hạn; lịch cũ còn cách hơn 24 giờ được xét lại ngay. Lịch tạo repo mới vẫn có thể chờ tới 7 ngày. Chỉ commit thay đổi source có ích, không tạo commit rỗng hoặc sửa workflow để đạt số lượng. `jarvis-companions.timer` gọi
`/api/cron?only=companions` mỗi **5 phút + 0–30 giây ngẫu nhiên** (`AccuracySec=1s`) để tìm việc
đã tới hạn. Đây là độ trễ thăm dò khi VM hoạt động bình thường; thời điểm thực thi còn phụ thuộc
khóa, API và ngân sách lượt chạy. `dailyPushes` là **trần commit/ngày**, không phải mục tiêu cố
định; `0` tạm dừng phần kho phụ. Quét dọn và ngó kho chính vẫn ở `jarvis-cron.timer`.

Service chờ HTTP tới 300 giây, systemd tới 330 giây, bao quanh ngân sách runtime tối đa 240 giây.
Đổi unit trong repo chưa tự đổi unit trên VM: làm theo [bước cài lại lịch Ollama](oracle/README.md#cập-nhật-lịch-ollama-trên-vm)
sau phát hành app. Nhiều kho có thể cần nhiều lượt; theo dõi trạng thái và tiến độ trong sổ.

Harness tham khảo [AgentOrchestrator.cs](../../jarvis-code/src/JarvisCode.Core/Agent/AgentOrchestrator.cs),
[ContextWindows.cs](../../jarvis-code/src/JarvisCode.Core/Agent/ContextWindows.cs),
[TurnRecovery.cs](../../jarvis-code/src/JarvisCode.Core/Agent/TurnRecovery.cs),
[SystemPromptBuilder.cs](../../jarvis-code/src/JarvisCode.Core/Agent/SystemPromptBuilder.cs) và
[OllamaProvider.cs](../../jarvis-code/src/JarvisCode.Providers/Ollama/OllamaProvider.cs): giới hạn ngữ
cảnh theo tệp đầy đủ, sửa phản hồi lỗi với số lần hữu hạn, và tuần tự hóa các thao tác ghi.
Chương trình model sinh ra không được thực thi trên máy chủ web; kiểm thử runtime dùng các mô
phỏng cô lập, không gọi GitHub/Ollama/database thật.

**Nhánh tự chữa mới là phần đáng tiền.** Nếu lịch ĐÃ bị tắt vì im lặng thì một commit mới **không
tự bật nó lại** — GitHub đòi một lượt bật tường minh. Nên khi thấy `disabled_inactivity`, vòng
nuôi gọi `PUT .../workflows/{file}/enable` rồi ghi mốc ngay, bất kể còn hạn. Thiếu nhánh này thì
hệ thống nuôi được kho khoẻ nhưng bó tay trước đúng cái kho đã ngã.

**Và một điều CỐ Ý KHÔNG LÀM:** kho bị tắt **tay** (`disabled_manually`) thì để nguyên, kể cả khi
Gia chủ bấm「Nuôi ngay」. Đó là quyết định của một con người; bật lại giùm là cãi lại, mà cãi lặng
lẽ. Sổ chỉ hiện đỏ và nói ra. Luật này có hai ca riêng trong script kiểm chứng, và chúng **đếm số
lượt PUT** chứ không chỉ đọc kết quả — "không ghi gì cả" là một hành vi.

### Hai chỗ lệch khỏi bản phác, và vì sao

- **Sổ nằm trong `app_settings`, không phải bảng `github_stations` riêng.** Lý do nặng nhất không
  phải「đỡ một migration」mà là `assertTablesCovered` (`src/lib/mirror/pgSync.ts`): nó **ném** khi
  database đích có một bảng không nằm trong `SYNC_TABLE_ORDER`. Một bảng mới mà quên khai ở đó
  không hỏng lúc migrate, không hỏng lúc chạy — nó hỏng **giữa một lượt chuyển trạm**, tức đúng
  lúc đang có sự cố. Đổi lại, sổ tự đi theo mọi lượt chuyển trạm (điều kiện: mọi trạm chung
  `ENCRYPTION_KEY`), y như sổ gương trạm.
- **Có thêm lượt gọi `enable`** — bản phác chỉ có commit. Xem「nhánh tự chữa」ở trên.

### Chỉ TRẠM ĐANG HOẠT ĐỘNG mới nuôi (13/08/2026)

Cái giá của「sổ đi theo mọi lượt chuyển trạm」lộ ra ngay sau đó, và nó không hiện ra bằng một
dòng đỏ nào. Ba điều đều đúng và đều vô hại khi đứng riêng: mọi trạm mang cùng `vercel.json`
(cùng cron `0 3 * * *`), `newMirrorStation` rải `CRON_SECRET` cho mọi trạm, và `runKeepalive`
chỉ đọc sổ của database nó đang nối. Ghép lại thì sau lượt chuyển trạm đầu tiên, **trạm cũ vẫn
giữ bản sao của sổ và cron của nó vẫn chạy** — hai trạm cùng nuôi một kho, không thấy nhau, vì
`lastCommitAt` nằm ở hai database khác nhau.

Kho vẫn sống; mục tiêu vẫn đạt. Nhưng nó đi ngược đúng thứ `KEEPALIVE_INTERVAL_DAYS` đánh đổi để
có — dấu chân nhỏ nhất có thể. Ca xấu hơn là một trạm đã nghỉ hẳn mà project Vercel vẫn sống: nó
đẩy commit vào kho của người ta mãi mãi, và không dòng sổ nào của trạm đang phục vụ hé ra điều đó.

Phép gác là `reviewKeepaliveDuty` (`validation/githubStations.ts`), so `SITE_ID` với
`activeSiteId` của bảng điều phối — cùng hình dạng với `activeSiteCheck` bên `mirrorSwitch.ts`.
Ba điều đáng nhớ:

- **Chỉ gác việc thứ tư.** Ba việc quét dọn vẫn chạy ở mọi trạm: chúng chỉ đụng dữ liệu của chính
  database ấy. Nuôi kho là việc DUY NHẤT ở `/api/cron` đẩy thay đổi ra ngoài, lên một thứ dùng chung.
- **FAIL-OPEN, và chiều của nó mới là phần khó.** Không đọc được bảng, hay trạm chưa khai
  `SITE_ID` (deploy cũ, máy phát triển) → **vẫn nuôi**. Thà thừa một commit còn hơn để cả hệ
  thống lặng lẽ thôi nuôi vì một lượt đọc bucket hụt — mà im lặng đúng là hình dạng hỏng cả §7
  sinh ra để chống.
- **Không gác tay người.** Nút「Nuôi ngay」và「Chạy vòng nuôi」không đi qua phép gác này: đó là
  một con người bấm, cùng lẽ với luật `disabled_manually`.

Hai ca đột biến đã thử, và cả hai làm script kiểm chứng đỏ đúng chỗ: gỡ hàng rào trạm nghỉ →
*„Trạm nghỉ mà vẫn nuôi thì hai trạm cùng đẩy commit lên một kho"*; lật fail-open thành
fail-closed → *„Không đọc được bảng điều phối thì vẫn phải nuôi"*.

### PAT — cần gì và nguy hiểm ra sao

Scope **`repo` + `workflow`** (classic), hoặc **Contents: read/write + Actions: read/write**
(fine-grained). Tệp mốc nằm trong `.github/` nhưng NGOÀI `.github/workflows/` nên tự nó không đòi
`workflow`; nhưng cùng cái PAT ấy còn được `scripts/newGithubKhoiloi.mjs` dùng để đẩy chính
workflow lên, và **thiếu `workflow` là lỗi hay gặp nhất của cả lối này** — nó chỉ lộ ra ở đúng
bước cuối cùng.

Riêng lượt **tạo kho khôi lỗi mới** có contract chặt hơn: chỉ nhận **classic PAT** đủ `repo`, `workflow`
và `delete_repo`. `delete_repo` phải được chứng minh trước mutation
đầu tiên để rollback được repo đã xác nhận tạo. Fine-grained PAT không công bố permission thực qua
`X-OAuth-Scopes` trước khi repo mới tồn tại; dù một token Administration: write có thể xoá, script
không đoán quyền rồi bắt đầu một giao dịch phá huỷ được.

PAT nguy hiểm hơn cookie game một bậc: cookie mở một tài khoản game, PAT thì **push được mã** vào
kho đang chạy khôi lỗi. Nên nó lưu bằng `secretBox` (`ENCRYPTION_KEY`) y như cookie, và quyền quản
là **mã riêng chỉ Gia chủ** — không dùng lại `admin.panel`, cũng không dùng lại `site.switch`.

**Đọc lại được PAT đã ghi (13/08/2026).** GitHub không cho xem lại token đã phát, nên sổ này là bản
duy nhất còn giữ nó — mà cùng cái PAT ấy còn phải dán tay vào Actions secret của kho, vào một lượt
`github:remove`, hay vào lượt dựng kho thứ hai của cùng tài khoản. Nút **「Hiện PAT để chép」** trong
form Sửa kho gọi `revealGithubStationPatAction`: gác đúng `github_station.manage`, mở đúng **một**
slug mỗi lượt, và chỉ chạy khi có người bấm. Thứ KHÔNG đổi là `viewOf` — `StationView` vẫn không
mang phong bì, nên mở tab admin vẫn không kéo PAT nào xuống trình duyệt. Bản rõ hiện ra **ngoài**
ô nhập: ô ấy để trống mới đúng nghĩa「giữ PAT cũ」, và đổ token vào đó nghĩa là lượt bấm「Cập nhật
kho」kế tiếp sẽ đẩy ngược chính bí mật vừa xem lên máy chủ để mã hoá lại mà chẳng được gì.

### Tạo kho GitHub từ admin hoặc `new-github-khoiloi.bat`

Từ **1.3.72**, **Tông Môn → Kho GitHub → Tạo kho GitHub mới** tạo repo công khai thật,
đẩy workflow, đặt secret, ghi sổ rồi khởi chạy. Từ 1.3.94, repo khởi tạo không nhận bản đông lạnh
của worker; workflow tải runtime hiện hành khi lên ca, để source dự án trong repo hoàn toàn độc lập.
Tài khoản được lấy từ PAT; không nhập
owner hoặc WORKER_ID. Nếu repo đã tồn tại hoặc không xác minh được trạng thái, lượt tạo dừng
trước mọi thay đổi trên GitHub.

| Mục | Bỏ trống |
|---|---|
| PAT | Bắt buộc classic PAT có `repo`, `workflow`, `delete_repo` |
| Tên repo | Để trống thì Ollama đặt tên; tên này phải khác mọi tên khôi lỗi |
| Tệp workflow | `linh-su.yml`; có thể dùng basename `.yml`/`.yaml` khác |
| Giới hạn lượt đẩy mỗi kho phụ | `5`; chấp nhận `0..24`, `0` tạm dừng kho phụ |

Nếu lượt tạo dừng trước GitHub, form trả đúng nhóm nguyên nhân — PAT bị từ chối, scope còn thiếu,
input sai, sổ không đọc được, công cụ/payload trên máy chủ hỏng hoặc tên đang bị một lượt khác giữ.
Mỗi lỗi có `diagnosticId` 16 ký tự để đối chiếu journal. Dòng journal chỉ mang id, stage, step và
failure code hữu hạn; không ghi exception, stack, đối số, môi trường, PAT/token hay tên kho.

Tên workflow được dùng cả lúc khởi chạy, tự gọi lượt kế và deploy sau này. `WORKER_ID` được
tạo riêng với tên repo chính, bị chặn nếu trùng repo hoặc bất kỳ tên khôi lỗi đang có. Workflow/
WORKER_ID của repo do luồng mới tạo được khóa trong form Sửa; các dòng đăng ký cũ vẫn có thể
chỉnh để khớp repo đang có. Thay PAT khi sửa phải dùng token của cùng tài khoản.

> **16/08/2026 — bốn công cụ trong tài liệu này nay CHẠY TRÊN VM.** Sổ Kho GitHub nằm trong
> Postgres của backend, mà Postgres ấy chỉ nghe `127.0.0.1` trên `jarvis-oci-01`. Nên
> `github:new`, `github:remove`, `github:deploy` và `roster:purge` đều đi qua
> `npm run vm -- npm run <lệnh>`, chạy trong `/opt/jarvis/ops-repo`. **Cách dùng của người
> bấm đúp KHÔNG đổi** — chính các tệp `.bat` đã gói việc ấy lại.
>
> Hai hệ quả đáng nhớ:
> - **`gh` nay nằm trên VM, không phải máy nhà.** Câu「cài `gh` bằng winget」ở các bản trước
>   đã hết đúng cho `github:new`; nó chỉ còn đúng cho `update-usage-cookie` (tệp duy nhất
>   không đụng database nên vẫn chạy ở máy nhà, và cần một lượt `gh auth login` qua trình duyệt).
> - **PAT không bao giờ nằm trên dòng lệnh.** `.bat` hỏi kín ở máy nhà rồi chuyển qua cờ
>   `--env` của `npm run vm`: giá trị đi bằng STDIN của một lượt ssh riêng vào một tệp `0600`
>   trên tmpfs, và bị xoá kể cả khi lệnh hỏng. Lý do: `sudo` ghi TRỌN dòng lệnh vào
>   `/var/log/auth.log`, nên `sudo -u jarvis env GITHUB_PAT=…` là chép một PAT có quyền
>   `repo`+`workflow`+`delete_repo` vào một tệp log dạng chữ.

Launcher hỏi PAT ở chế độ ẩn rồi hỏi ba mục tùy chọn, kể cả khi PAT đã có trong environment.
Giá trị được kiểm tra trước khi đưa sang VM. UI và `github:new` dùng chung service
`src/lib/services/githubProvisioning.ts`; UI đọc workflow từ release đang phục vụ, CLI đọc Git
HEAD. Cả hai chỉ stage đúng workflow, không còn cần sinh package/lockfile cho repo. Xem trước mà
không tạo repo:

```sh
npm run github:new -- --dry-run --owner example-owner --repo example-repo --workflow-file nightly.yaml --daily-pushes 7
```

`--owner` chỉ dùng cho dry-run không PAT. Chạy thật lấy owner từ `GITHUB_PAT`. Launcher giữ
`--dry-run` và `--no-pause`; ba giá trị tùy chọn được hỏi trực tiếp.

#### Tạo kho chính và bổ sung kho phụ bằng Ollama (10/09/2026)

Service provisioning chung ghi station với `companionRepos: []` và `companionCountOverride:
null`, rồi gọi một lượt `runLlmCompanionNurture` cho đúng station ấy. Phần còn thiếu được cron
bổ sung sau. `newGithubKhoiloi.mjs` còn dành cho caller cũ và kiểm payload dry-run; UI/launcher
mới không gọi luồng tạo live riêng của script cũ.

Lượt tạo kiểm PAT/quyền, trùng tên, payload và công cụ trước khi tạo repo. Git và `gh` chạy bất
đồng bộ, PAT qua environment/header và secret qua stdin. Deadline chung là 240 giây, trong đó
30 giây dự phòng dọn dẹp. Repo chỉ được rollback khi create trả thành công rõ ràng; trước khi
xóa phải khớp ID/HEAD và không có station tham chiếu, sau xóa phải xác minh 404. Kết quả mơ hồ
yêu cầu kiểm tra repo theo slug trước khi thử lại.

Kho chính đã được ghi sổ sẽ được giữ lại nếu Ollama lỗi hoặc hết thời gian. Không chạy lại
`github:new` để bù kho phụ, vì lệnh đó dựng thêm một khôi lỗi. Dùng:

```sh
npm run vm -- npm run github:companions:backfill -- --dry-run
npm run vm -- npm run github:companions:backfill -- --repo owner/repo
```

Backfill đọc số kho hiện có và mục tiêu rồi chỉ chọn các station còn thiếu. `--repo` cũng nhận
tên kho nếu tên ấy không trùng ở nhiều owner. **Dry-run chỉ đọc cấu hình** và in số lượng:
không gọi GitHub/Ollama/control API, không tạo repo, không ghi sổ. Lượt thật gọi cùng runtime
Ollama với cron, có thể tiếp tục phát triển các kho hiện có của station được chọn. Ngân sách
CLI là 120 giây cho một lượt; kết quả in số kho còn thiếu đã đọc lại từ sổ để chạy tiếp khi cần.

`npm run verify:companion-backfill` kiểm luật số lượng/lọc station hoàn toàn cục bộ.
`npm run verify:github-bundle` kiểm thứ tự create → remember → push và policy scope của worker.
`verify:github-companions` chỉ còn kiểm các template fixture cũ, không chứng minh runtime Ollama.

#### Luật đặt tên: `scripts/khoiloiNaming.mjs`

Kho dựng ra là CÔNG KHAI, nên mọi cái tên script tự đặt đều bị cấm mang **mười một từ**: `auto`,
`hh3d`, `hoathinh3d`, `worker`, `action`, `workflow`, `github`, `khoiloi`, `khoi-loi`, `linhsu`,
`linh-su`. Ba từ đầu buộc kho vào đúng cái trò nó đang cày — một lượt gõ「hh3d」vào ô tìm kiếm của
GitHub là ra sạch cả đàn. Bốn từ giữa dựng chân dung「kho sinh ra để xài quỹ phút Actions」, đúng
thứ đã khiến GitHub gỡ `gautamkrishnar/keepalive-workflow`. Bốn từ cuối (thêm 17/08/2026) là chữ
của CHÍNH TA: chúng không nói gì với người lạ, nhưng chúng nối các kho lại với nhau.

**Từ 17/08/2026 không còn tiền tố nào cả.** `randomSoftwareName()` rút hai từ trung tính; tên mới
từ 19/08 mang thêm 16 ký tự hex (64 bit), như `cobalt-relay-0123456789abcdef`. Đời đầu của luật
này dùng 4 hex và vẫn được nhận diện để dọn. Từ 11/09/2026, tên repo chính và `WORKER_ID` được
tách hẳn: repo là tên công khai trên GitHub, còn `WORKER_ID` là danh tính runner nội bộ. Hai tên
này không được trùng nhau, và repo chính cũng không được trùng bất kỳ tên khôi lỗi đang điểm danh.
Không có mốc thời gian trong tên: `…-20260813-233056-6143` là chữ ký của một cỗ máy sinh tên, còn
`cobalt-relay-4f2a` thì không.

Từ 13/09/2026, lớp trình bày công khai cũng không còn một khuôn chung. SHA-256 của `WORKER_ID`
chọn một hồ sơ đã soát gồm chủ đề, bố cục README, About, tên workflow và tên job. Cùng một kho luôn
nhận lại đúng hồ sơ ấy qua mọi lượt phát hành; kho khác rơi vào tổ hợp khác mà không cần gọi model
lúc deploy, nên chạy lại không tạo commit chỉ vì câu chữ đổi ngẫu nhiên. Hồ sơ không nội suy
`WORKER_ID`, URL hay thuật ngữ vận hành vào phần công khai.

Cái giá đã cân nhắc: mất phép「nhìn tiền tố biết là máy ở trọ」trên dashboard, và lượt XOÁ mất bộ
lọc theo tiền tố. Bù lại, `looksLikeKhoiloiRepoName` nay hỏi **hình dạng** (`GENERATED_NAME_SHAPE`:
hai từ thường + 4 hex đời cũ hoặc 16 hex đời mới) rồi mới hỏi các tiền tố ĐỜI CŨ — đủ hẹp để
khoanh vùng ứng viên, đủ tầm thường để không nói gì với người lạ. Tiền tố chưa bao giờ là giấy
phép xoá; `Evidence` mới là.

Hai sợi dây MỀM còn lại, biết mà chấp nhận: `name` trong `package.json` của mọi kho đều là
`scheduled-tasks` (lockfile dựng một lần rồi dùng chung, nên tên gói phải giống nhau), và tệp
workflow vẫn tên `linh-su.yml` ở mọi kho. Cả hai chỉ lộ khi người ta MỞ TỆP ra đọc, khác hẳn tên
kho vốn hiện ngay trên ô tìm kiếm.

Luật này chỉ áp cho tên **script SINH RA**, không áp cho tên **người ta KHAI BÁO** trên form Kho
GitHub — những kho dựng trước lượt đổi vẫn mang tên `auto-hh3d-linh-su-…` hoặc `linh-su-…` và vẫn
phải ghi sổ được. Vì thế phép kiểm nằm ở `khoiloiNaming.mjs` chứ không nằm trong
`reviewStationIdentity`. Cùng lẽ ấy, luật mới cũng từ chối `tong-mon-khoiloi` (id khôi lỗi trên
VM) — vô hại, vì id ấy đặt trong `.env` của VM chứ không đi qua đường sinh tên này.

Hai thứ luật này **không** với tới, vì chúng không phải tên do script đặt: đường dẫn
`scripts/worker.mjs` (chép nguyên từ kho web, dùng chung với VM) và hai origin nướng vào workflow.
`WEB_URL` của worker đi thẳng `https://158.180.59.36.sslip.io` để nhịp poll năm giây không đốt
Edge Requests Vercel; `WORKER_FALLBACK_URL=https://auto-hh3d.online` chỉ mở khi đường trực tiếp
hỏng. Riêng workflow **Xem Quảng Cáo** mặc định dùng `https://auto-hh3d.online` làm `WEB_URL`, vì
các zone quảng cáo chỉ được bật trên hostname production chính thức. Tên miền Vercel cũ đã đóng và chỉ
còn trang hướng dẫn chuyển tiếp; workflow không được gọi nó nữa.

Vẫn cần `gh` (chỉ vì lượt đặt secret — sealed-box, xem đầu `newGithubKhoiloi.mjs`), nhưng **không
cần `gh auth login`**: PAT đi qua biến `GH_TOKEN` của riêng lượt chạy ấy. Cài `gh`:
`winget install --id GitHub.cli`.

Các phép kiểm chạy TRƯỚC khi tạo bất cứ thứ gì, vì một kho công khai mồ côi thì phải vào GitHub
xoá tay: PAT còn sống và đủ scope, và `WORKER_ID` chưa ai mang — hỏi thẳng bảng `workers`, không
chỉ tin vào mốc giây trong tên.

**Sổ KHÔNG còn trần số kho** (gỡ 18/08/2026; trước đó là 8, hằng `GITHUB_STATION_LIMIT`). Cái giữ
chỗ của nó là thứ tự theo NHU CẦU: `keepaliveOrder` đưa kho chính gần vách 60 ngày nhất lên trước,
còn vòng Ollama xử lý các kho phụ theo tiến độ được lưu. Khi ngân sách hết, kết quả ghi
ra `skipped` để lượt sau tiếp tục. Đo 18/08: 8 kho chính
khoẻ xong trong dưới một giây, tức ~0,12s một kho.

### Vận hành

Tab **Kho GitHub** trong trang Tông Môn. Mỗi dòng hiện đếm ngược tới mốc tắt lịch của kho chính,
các repo phần mềm, tiến độ dự án và kết quả push gần nhất. **Nuôi ngay** ép
heartbeat của kho chính; **Chạy vòng nuôi** diễn tập cả hai vòng đúng như cron; **Sửa** cho đổi
số kho phụ riêng hoặc dùng mặc định toàn cục; **Xoá** xử lý nhóm primary theo luật xoá ở §8.

### Promote một repo phụ thành repo chính (24/09/2026)

Trong trang chi tiết station, nút **Promote làm repo chính** đổi vai trò mà không xoá repo. Repo
phụ được chọn phải còn đúng GitHub ID đã ghi sổ và không ở trạng thái `pendingDelete`. Backend
đóng Actions của repo đích trong lúc staging, chỉ ghi/cập nhật đúng workflow khôi lỗi lên nhánh
`main`, đặt `WORKER_TOKEN`, rồi mới tắt Actions của primary cũ và bật repo mới. Toàn bộ source,
package manifest, README và file dự án cũ giữ nguyên. Nếu primary cũ tồn tại, nó được đưa vào
`companionRepos` với `actionsDisabled: true`; station deferred thì không sinh một repo cũ giả.

Lịch sử được giữ: nếu repo đích đã có `main`, cây của `main` là base; nếu default branch khác
`main`, commit đầu nhánh ấy vẫn nằm trong parents của commit promote. Payload có đúng một path
workflow nên không dọn hoặc ghi đè source riêng của dự án. Sau cutover station giữ nguyên PAT,
WORKER_ID, quota và cấu hình Ollama, đổi `repo`, `githubId`, `initialCommitSha` sang primary mới,
đồng thời chuyển trace phát triển của repo ấy vào `primarySource` để vòng nuôi tiếp tục cập nhật code
cũ. Repo chính cũ khi hạ vai trò cũng mang theo trace source trước đó thay vì bị coi là repo trắng.

Khóa session giữ đồng thời `provision-owner`, slug cũ, slug mới, WORKER_ID và hai khóa companion,
nên provisioning/xoá/nuôi không chen vào giữa. Nếu lỗi xảy ra trước khi registry commit, backend
ưu tiên fail-safe: tắt Actions của repo mới và bật lại primary cũ nếu nó vốn đang bật. Vì vậy trạng
thái lỗi có thể cần kiểm tra tay, nhưng không được phép kết thúc với hai repo cùng chạy một worker.
Regression: npm run verify:github-primary-promotion và npm run verify:github-nurture-ui.

### Promote từ máy Windows bất kỳ

promote-github-primary.bat chỉ cần Windows OpenSSH Client và private key OCI. Nó không chạy logic promote dưới máy gọi: BAT SSH vào /opt/jarvis/ops-repo, nạp /opt/jarvis/shared/.env, chạy npm run github:promote cùng service với web UI. Bởi vậy PAT/WORKER_TOKEN/database URL không đi qua máy gọi hoặc command line SSH.

Ví dụ:

    promote-github-primary.bat --station owner/primary-cu --repo project-phu --visibility private
    promote-github-primary.bat --station owner/primary-cu --repo project-phu --visibility public --yes --no-pause
    promote-github-primary.bat --station owner/primary-cu --repo project-phu --dry-run

Visibility nhận keep, public, private; mặc định keep. Lượt đầu luôn là dry-run đọc GitHub ID, visibility hiện tại, primary cũ và target. Chỉ lượt thứ hai mới ghi workflow, secret, visibility, Actions và registry. Nếu registry commit lỗi, service tắt target, trả visibility cũ và bật lại Actions primary cũ khi cần.

### Một cấu trúc workflow cho mọi lối vào (29/09/2026)

Tạo repo chính trên UI, promote repo phụ trên UI, CLI `github:new` và lượt phát hành cả đội đều
render qua `buildWorkflowOnlyPayload`. Contract của Jarvis trong repo là đúng một path
`.github/workflows/<workflowFile>`; source, package manifest và README của dự án không thuộc payload
này. `verify:github-workflow-parity` dựng cùng một worker bằng helper UI và builder trực tiếp rồi so
byte, đồng thời khóa cả bốn call-site để chúng không trôi về full source bundle.

Workflow từ 1.3.103 bật `WORKER_SELF_UPDATE=1`. Khi runtime thấy web sang bản khác, nó ngừng nhận
việc, chờ đàn đang giữ kết thúc rồi thoát mã 90. Bước `Trực ca` giữ mã ấy trong `LINH_SU_EXIT`, coi
90 là kết thúc sạch; bước `Phát lượt kế` chỉ với mã 90 được bỏ phanh chết-yểu và dispatch ngay một
run mới. Run mới tải bundle hiện hành vào `RUNNER_TEMP`, nên repo dự án vẫn không bị sửa source.

Lượt **Ghi vào sổ** tự ngó kho ngay sau khi lưu, nên một PAT dán nhầm chết trước mặt người vừa
dán chứ không phải trong một lượt cron lúc ba giờ sáng. Với kho mới, lượt ấy ghi luôn một commit
thật — tức chứng minh trọn đường「PAT này push được mã vào kho này」.

Muốn soi từ dòng lệnh thì gọi thẳng cron; hồi đáp mang câu chữ của từng kho:

```
curl -H "Authorization: Bearer $CRON_SECRET" https://<trạm>/api/cron
```

### Bằng chứng: `npm run verify:keepalive-live` (14/08/2026)

Luật thì đã có `verify:github-stations` lái qua `fetch` giả (24 nhóm ca, kể cả hai ca đột biến:
gỡ hàng rào `disabled_manually` và lệch biên một ngày — cả hai làm script đỏ đúng chỗ). Nhưng
`fetch` giả chỉ chứng minh được「mã phản ứng đúng với câu trả lời ta bịa ra」. Phần còn lại —
GitHub thật có trả lời như ta đã bịa không — nay có công cụ riêng, và nó **không ghi commit nào**
(chỉ đọc, cộng một lời gọi `enable` vốn không đổi gì).

Ba giả định đang gánh cả nhánh tự chữa, đo trên 6 kho ngày 14/08/2026:

| Giả định | Kết quả |
|---|---|
| `GET …/actions/workflows/{file}` trả `state` đọc được | ✔ 6/6, đều `"active"` |
| **`PUT …/enable` trên workflow ĐANG BẬT vẫn trả 204** | ✔ 6/6 |
| `GET …/contents/.github/heartbeat.txt` trả 200 kèm `sha` | ✔ 6/6 |

Giả định giữa là cái đắt nhất và trước đó **chỉ sống trong một dòng bình chú** của
`enableWorkflow`. Nhánh tự chữa gọi `enable` TRƯỚC khi ghi mốc, nên nếu GitHub trả 409/422 cho
một workflow đang bật thì hàm ấy ném — ở đúng lượt chạy mà cả tính năng sinh ra để phục vụ. Nay
nó là một phép đo.

**Còn hai nhánh chưa gặp ngoài đời:** `disabled_inactivity` và `disabled_manually` vẫn chỉ có
bằng chứng từ `fetch` giả — muốn gặp cái đầu phải đợi một kho im 60 ngày thật. Script tự in ra
danh sách「chưa gặp」ở cuối mỗi lượt, nên không ai phải nhớ điều này.

Gặp `disabled_inactivity` thì script cố ý **không** tự bật: bật mà không ghi mốc thì kho vẫn đứng
ở ngày thứ 60. Nó chỉ hiện đỏ và chỉ sang nút「Nuôi ngay」— lối làm CẢ HAI việc.

### Lời báo lỗi nay mang ĐỘ KHẨN

Một lượt nuôi hỏng trước đây chỉ nói được「GitHub trả 401」, mà câu ấy không phân biệt hai cảnh
cách nhau rất xa: PAT chết trên một kho vừa ghi mốc tuần trước thì còn 53 ngày để sửa; cùng câu
lỗi ấy trên một kho ghi mốc lần cuối 58 ngày trước nghĩa là còn **hai** ngày — và khi lịch đã tắt
thì một commit mới không tự bật lại được.

Nên mọi ngả trả lỗi của `pingStation` nay ghép thêm một mệnh đề: *"lượt ghi cuối N ngày trước,
còn M ngày trước mốc tắt lịch"*, và khi `M ≤ 20` thì câu ấy đổi thành **SỬA NGAY**. Kho chưa từng
ghi được mốc nào cũng có câu riêng — với kho mới dựng thì đó là lượt thử PAT đầu tiên, với kho cũ
thì đó là dòng đáng lo nhất trong sổ.

### Dọn sổ điểm danh: `purge-roster.bat` (14/08/2026)

```
npm run roster:purge                     mọi dòng tông môn im quá 24 giờ
npm run roster:purge -- --dry-run        soi danh sách, không gỡ gì
npm run roster:purge -- --older-than 6   đổi ngưỡng im lặng (giờ)
npm run roster:purge -- --force          gỡ cả dòng có trong sổ Kho GitHub
```

Sổ điểm danh là sổ **ĐĂNG KÝ**, không phải danh sách tiến trình: `recordWorkerSeen` chỉ biết thêm
và cập nhật, nên một cái tên vào rồi ở lại vĩnh viễn. `forgetWorker` chỉ gỡ được khôi lỗi RIÊNG
(nó lọc theo `userId`), nên dòng của khôi lỗi **tông môn** đã chết thì trước đây không cửa nào
dọn. Đo 14/08/2026: `github-khoiloi` im 11 giờ và `github-khoiloi-20260813-101341` im 20 giờ, cả
hai vẫn nằm trong tab Khôi Lỗi như thể đang trực.

Bốn hàng rào, xếp từ thứ không nhường tới thứ nhường được (`reviewRosterRow`, thuần, 12 ca kiểm
trong `verify:github-removal`):

1. **Khôi lỗi RIÊNG thì không đụng** — máy ở nhà người ta, họ đã có nút gỡ riêng.
2. **Đang giữ đàn thì không gỡ, `--force` KHÔNG mở được** — giữ đàn nghĩa là nó vừa gõ cửa xong.
3. **Có trong sổ Kho GitHub thì không gỡ** (trừ `--force`) — runner đang giữa hai lượt Actions
   trông y hệt một cái xác, và gỡ nhầm là mở đường cho `github:new` dựng một khôi lỗi TRÙNG ID.
4. **Chưa im đủ lâu thì chưa gỡ** — mặc định 24 giờ, rộng hơn hẳn mức cần thiết vì hai cái giá
   không cân nhau.

Phép gỡ dùng lại `purgeRosterRow` của lượt xoá kho: nó không xoá một phát rồi đi mà **canh cho
tới khi dòng chịu nằm im** — một runner vừa mất kho còn thoi thóp ~52 giây và sẽ tự ghi lại tên.
Nhờ vậy nếu phép phân loại lỡ nhắm vào một dòng còn sống thì vòng canh kêu lên, thay vì lặng lẽ
đánh nhau với nó.

**Chạy được ở BẤT KỲ trạm nào** — đây là điều kiện, không phải tiện nghi. Sổ điểm danh nằm trong
database của trạm đang hoạt động, mà trạm ấy đổi bất cứ lúc nào. Ba nấc:

1. Bảng điều phối trên OCI cho biết trạm nào đang hoạt động — nó không nằm trong database nào cả,
   nên còn đọc được kể cả khi mọi chuỗi kết nối dưới máy đã chết.
2. Sổ gương dưới máy → chuỗi kết nối của trạm ấy (`resolveActiveStationPg`).
3. Sổ dưới máy cũng chết → **hỏi thẳng Vercel** (`pullStationPgFromVercel`, `vercel env pull`
   trong một thư mục tạm). Đường này ra đời ngày 14/08/2026, khi một lượt chuyển trạm xoá project
   cũ và cả `.env` lẫn `.env.local` cùng trả `password authentication failed` — mọi công cụ chết ở
   dòng đầu, kể cả những công cụ chỉ cần ĐỌC. Cần `VERCEL_TOKEN_<TÊN TRẠM>` trong `.env.local`;
   chìa Vercel không xoay theo lượt chuyển trạm nên nấc này còn đứng khi mọi nấc khác đã đổ.

Đây cũng là lối mà `verify:keepalive-live` dùng, và là thứ mọi công cụ dòng lệnh cần sổ nên dùng.

---

## 8. Xoá một kho: bấm đúp `remove-github-khoiloi.bat` (13/08/2026)

Nửa đối xứng của §7, và nó hỏi đúng MỘT thứ y như lượt dựng: **PAT của tài khoản giữ kho**. Tài
khoản suy từ chính token, kho khôi lỗi trên đó thì script tự tìm.

```
npm run github:remove -- --dry-run            soi kế hoạch, không xoá gì
npm run github:remove -- --repo <tên kho>     chọn khi tài khoản có nhiều kho
npm run github:remove -- --force              xoá kể cả khi khôi lỗi ấy đang giữ đàn
```

`github:remove` **chỉ xoá repo khôi lỗi chính** rồi bỏ
dòng station. Các repo phần mềm giữ nguyên source và lịch sử như các dự án độc lập; vì không còn
trong station, vòng nuôi tự ngừng chạm chúng. Đây là ranh giới phá huỷ có chủ ý: một lệnh vốn được
xác nhận bằng tên repo chính không được ngầm mở rộng thành xoá các repo phụ.

### Nút Xóa trên trang admin

Nút **Xóa** ở một station áp dụng cho toàn bộ repo chính đã đăng ký của cùng tài khoản GitHub.
Đích xóa chỉ được lấy từ trường `repo` của các station cùng owner; danh sách `companionRepos` và
repo đang chờ tạo chỉ dùng làm hàng rào chống trùng tên, không bao giờ được gửi tới API xóa.
Hộp xác nhận kể trước số repo chính sẽ mất vĩnh viễn và số repo phụ đã đăng ký được giữ nguyên.

Hệ thống xác minh tài khoản từ các PAT đã lưu, kiểm `full_name` và `githubId` của mọi repo trước
lệnh DELETE đầu tiên, rồi đòi GitHub trả 404 sau mỗi lượt xóa. Chỉ khi toàn bộ repo chính đã biến
mất thì các station cùng owner mới được gỡ khỏi sổ. Nếu một phần đã xóa nhưng lượt sau lỗi, sổ
vẫn giữ nguyên; chạy lại sẽ tiếp tục các repo còn lại.

Nếu GitHub xác nhận tài khoản đã bị đình chỉ/disabled, trả 451, hoặc tài khoản công khai không
còn tồn tại, bước xóa từ xa được bỏ qua và chỉ các station cùng owner bị gỡ. Một PAT hết hạn trong
khi tài khoản vẫn tồn tại, thiếu quyền, rate limit, lỗi mạng và lỗi 5xx không được coi là tài khoản
đã mất: thao tác dừng và giữ nguyên sổ. Khóa theo owner chặn provisioning mới, còn khóa từng
station chặn vòng nuôi repo phụ chạy xen trong thời gian xóa.

**Vì sao đáng có một công cụ, thay vì một cú bấm「Delete repository」:** một kho khôi lỗi để lại
dấu chân ở **ba** nơi, và hai nơi trong đó không nằm trên GitHub.

| Dấu chân | Bỏ lại thì sao |
|---|---|
| Kho trên GitHub | thứ duy nhất người ta nhớ |
| Dòng trong sổ Kho GitHub (trạm đang hoạt động) | vòng nuôi gõ vào một kho đã chết mỗi ngày, tab đỏ mãi; và vì `keepaliveOrder` xếp mốc rỗng lên ĐẦU, dòng ma còn ăn ngân sách trước cả kho còn thật |
| Dòng trong bảng `workers` | `github:new` TỪ CHỐI dựng lại một khôi lỗi trùng id — phép kiểm bên ấy hỏi thẳng bảng này, và một cái xác trả lời y như một người đang trực |

### PAT cần `delete_repo` — lượt dựng mới cũng đã đòi để rollback

Lượt dựng bundle hiện cần **`repo` + `workflow` + `delete_repo`** trên classic PAT; lượt xoá dùng
chính `delete_repo`, hoặc **Administration: read/write** với fine-grained token. Kho đời cũ có thể
được dựng bằng token thiếu quyền xoá, nên phép soát scope của `github:remove` vẫn đứng ngay đầu,
trước cả lượt đọc sổ — một lượt chạy thiếu quyền hỏng trong hai giây thay vì sau cả kế hoạch.

### Ba luật an toàn

1. **Nhận kho bằng BẰNG CHỨNG, không bằng tên.** Tên là thứ ai cũng đặt được. Ba loại bằng chứng,
   mỗi loại đứng một mình đã đủ: có trong **sổ**; có tệp **workflow** khôi lỗi; hoặc là một kho
   **rỗng** mang tiền tố quen (đúng thứ `gh repo create --push` chết giữa chừng để lại). Không có
   bằng chứng nào thì **`--force` cũng không mở được hàng rào này** — một cờ mang hai nghĩa là
   cách người ta xoá nhầm mà vẫn tin mình đang làm đúng việc mình định làm. Tiền tố tên chỉ để
   THU HẸP danh sách phải hỏi API, và nó hỏi cả tiền tố CŨ (`ALL_REPO_NAME_PREFIXES`) — bỏ tiền tố
   cũ đi là làm kho dựng trước lượt đổi tên tàng hình trước chính công cụ dọn của mình.
2. **Không xoá khi khôi lỗi ấy đang giữ đàn.** Xoá kho là giết runner tức khắc; `reapStaleJobs`
   kết liễu đàn ấy sau 3 phút bằng dòng「Khôi lỗi mất liên lạc」. Người mất một vòng cày là một đạo
   hữu nào đó, không phải người đang gõ lệnh — nên cái giá được NÓI RA trước. `--force` qua được,
   và đó là đúng vai của nó. Không suy ra được `WORKER_ID` thì cũng dừng: không biết id nghĩa là
   không hỏi được database, tức xoá mù. (Kho **rỗng** miễn hàng rào này — nó chưa từng chạy.)
3. **Xoá kho TRƯỚC, dọn sổ SAU.** Ngược lại là ca hỏng tệ nhất: gỡ sổ xong mà lượt xoá kho hụt thì
   kho vẫn chạy, vẫn giành đàn, vẫn cầm `WORKER_TOKEN` — mà không dòng nào ở đâu biết nó tồn tại.
   Một dòng sổ trỏ vào kho đã chết thì chỉ ồn, chữa bằng một cú bấm. Cùng hình dạng với LUẬT 4 của
   `mirror:remove`. Lượt xoá còn nghiệm thu bằng một `GET` trả 404 — `204` mới chỉ là lời hứa.

Dòng sổ được **lưu ra tệp trong `%TEMP%`** trước khi gỡ; trong đó có phong bì `pat` đã mã hoá, và
với một kho lỡ xoá nhầm thì đó là bản duy nhất còn lại của cái chìa ấy.

Kho đã bị xoá tay trên GitHub mà dòng sổ còn nằm đó cũng chạy được — bằng chứng `sổ` vẫn đủ, và
lượt ấy chỉ còn phần dọn sổ.

### Kiểm chứng

`npm run verify:github-removal` — 50 phép kiểm, thuần, không mạng không database. Hai ca **đột
biến đã thử**, cả hai làm script đỏ đúng chỗ: cho `--force` mở hàng rào「không bằng chứng」→
*„không bằng chứng + --force → VẪN từ chối"*; lệch biên `heldJobs > 0` thành `> 1` →
*„đúng MỘT đàn cũng đủ để chặn"* (ca THƯỜNG NHẤT, vì khôi lỗi GitHub có 2 ghế).

Phép moi `WORKER_ID` đọc **chính** bản mẫu `deploy/github/linh-su.yml` của repo này, và cố ý không so
với một giá trị cụ thể — id đổi được, còn thứ phải đúng mãi là「phép moi chạy được trên tệp THẬT」.

### Chưa có bằng chứng

Đã đo thật: ba ngả từ chối sớm (thiếu PAT · PAT lẫn khoảng trắng · PAT rác → GitHub 401), tất cả
thoát **mã 1** sau một lượt `fetch` — tức kỷ luật `process.exitCode` còn nguyên, không dính cú
`Assertion failed` mã 127.

**Chưa lượt nào xoá một kho thật.** Mọi thứ sau phép soát scope — soi ứng viên, hỏi đàn đang chạy,
`DELETE /repos`, gỡ sổ, gỡ dòng điểm danh — mới chỉ đúng trên giấy và trong phép kiểm thuần. Lượt
dọn kho rác đầu tiên là phép thử thật; chạy `--dry-run` trước, và đọc kỹ bảng「Sẽ XOÁ」.

---

## 9. Phát hành bản mới cho MỌI kho: `deploy-github-khoiloi.bat` (14/08/2026)

```
npm run github:deploy                       mọi kho đang bật trong sổ
npm run github:deploy -- --dry-run          soi kế hoạch, không đẩy gì
npm run github:deploy -- --repo <tên kho>   đúng một kho (kể cả dòng đang tắt)
```

### Ba cờ của lượt KHỞI ĐỘNG LẠI

Đẩy mã lên kho xong thì lượt Actions **đang chạy** vẫn giữ mã cũ tới lượt kế (~4 giờ). Ba cờ dưới
đây rút ngắn khoảng ấy, và mỗi cờ mở đúng một hàng rào — luật đầy đủ ở `reviewRestart`.

| Cờ | Mở cái gì | Cái giá |
|---|---|---|
| `--restart` | huỷ lượt đang chạy **mã CŨ**, phát lượt mới | không có — lượt ấy đằng nào cũng sắp bị thay |
| `--force` | huỷ cả khi khôi lỗi **đang giữ đàn** | đàn ấy hỏng sau ~3 phút (`reapStaleJobs`), và là đàn của đạo hữu khác |
| `--even-if-current` | cắt cả lượt đang chạy **ĐÚNG mã hiện tại** | mất phần việc lượt ấy đang làm dở |

`--even-if-current` sinh ra cho cảnh「đúng mã mà vẫn vô dụng」: runner còn thở, còn điểm danh, chạy
đúng bản mới nhất — mà vòng nào cũng gãy. Ca thật 19/08/2026: trang game dựng màn kiểm tra
Cloudflare, chín khôi lỗi đều sống mà mọi vòng đều `0 thuận`. Thứ cần lúc đó là một **runner** khác
(máy khác, IP khác), không phải một bản mã khác. `github:revive` không với tới vì nó hỏi sổ điểm
danh, mà những khôi lỗi ấy vẫn điểm danh đều.

Nó **không** nới hàng rào đàn-đang-giữ (vẫn cần `--force`), và **không** cắt lượt đang XẾP HÀNG —
lượt ấy chính là runner mới sắp vào ca; `cancel-in-progress: false` giữ đúng một-chạy-một-chờ nên
cắt cái đang chạy là đủ. Đi một mình không kèm `--restart` thì script thoát mã 2 kèm lời giải
thích, chứ không im lặng không làm gì.

Cửa bấm đúp: `force-github-khoiloi.bat` (đã truyền sẵn `--restart --force`), thêm
`--even-if-current` để bật mode bất chấp.

Từ 1.3.93, cửa này còn bật `--allow-partial`. Vòng phát hành vốn đã cô lập từng repository,
nhưng wrapper cũ lại dừng ngay sau dry-run nếu chỉ **một** station trả 404/PAT hỏng; vì thế các
kho lành không bao giờ bước tới lượt thật. Nay dry-run hỗn hợp được phép đi tiếp khi còn ít nhất
một kho lành. Lượt thật xử lý từng kho, trả exit `3` cho kết quả một phần, và batch in **OK MỘT
PHẦN**: kho lành đã lên bản, kho hỏng được liệt kê để sửa sau. Exit `1` vẫn dành cho lỗi chung hoặc
trường hợp không còn mục tiêu lành nào, nên hàng rào an toàn không bị nới.
### `WORKER_SOLVE_TURNSTILE`: tự bấm ô Turnstile (mặc định TẮT)

Khi worker vấp màn Cloudflare「Just a moment」, nó vốn chỉ ĐỨNG CHỜ (tối đa 45s) cho màn tự qua.
Đặt `WORKER_SOLVE_TURNSTILE=1` thì trong lúc chờ, worker còn tự **bấm ô tick Turnstile** bằng
chính browser của mình — cùng phiên, cùng IP, KHÔNG tiêm token từ đâu (cf_clearance khoá theo
IP+UA+TLS nên token giải ở nơi khác là vô hiệu; xem `attemptTurnstileClick` trong runCycle.mjs).

Hai giới hạn phải nói thẳng, đừng kỳ vọng nhầm:

- Chỉ giúp màn Turnstile **tương tác** (có ô để bấm). Màn managed non-interactive tự chạy, không
  có ô — cú bấm rơi vào khoảng không, vô hại.
- **Không chữa gốc IP.** Đo 19/08/2026: gốc chặn là danh tiếng IP trung tâm dữ liệu của GitHub
  Actions runner. Một IP đã bị đánh dấu thì bấm kiểu gì Cloudflare cũng phát lại màn kiểm tra.
  Đường chữa gốc là **proxy dân dụng / IP dân dụng**, không phải cờ này.

Vì thế nó TẮT mặc định (một cú bấm sai chỗ trên hạ tầng CHUNG có thể làm Cloudflare nghi hơn), và
đáng bật nhất cho **máy IP dân dụng** — nơi nó có cửa ăn thua. Đã đo cơ chế bằng
`npm run verify:turnstile` (Chromium thật, fixture iframe): tìm đúng iframe, tính đúng toạ độ ô
tick, cú bấm rơi đúng vùng. CHƯA đo được với Cloudflare thật — không dựng lại được màn ấy từ máy.

### Vì sao mãi tới nay mới có, và vì sao thiếu nó là một cái bẫy

**Kho khôi lỗi là một bản ĐÔNG LẠNH.** Workflow `checkout` chính kho ấy rồi chạy
`node scripts/worker.mjs` từ đó — nên mã nằm trong kho là mã sẽ chạy, mãi mãi. Trước bản này chỉ
có `github:new` (dựng) và `github:remove` (xoá), tức **đường sửa duy nhất là xoá đi dựng lại**.

Và nó không hiện ra ở đâu cả. `package.json` của kho sinh ra luôn khai `version: "1.0.0"`, nên
`readOwnVersion` khai đúng chuỗi ấy vào sổ điểm danh: bảy kho dựng ở bảy thời điểm khác nhau đều
hiện `1.0.0` trên dashboard — nhìn thì đều nhau, thực thì mỗi cái một đời mã. Đo 14/08/2026, ngay
lượt chạy khô đầu tiên: VM khai `0.83.1`, `github-khoiloi` khai `0.82.6`, và **5 trong 6 kho trọ
đang mang `scripts/worker.mjs` cũ** — trong đó bốn kho còn mang cả workflow trước lượt hạ ghế về 2.

> Ghi lại một câu SAI đã sống khá lâu, để phiên sau đọc phải bản cũ thì biết: *"khôi lỗi GitHub tự
> cập nhật, trễ ~4 giờ"*. Không. Cái tự lặp lại mỗi 4 giờ là **lượt chạy**, không phải **mã**.

### Hình dạng

| Mảnh | Ở đâu |
|---|---|
| Gói (danh sách tệp + nội dung) | `scripts/khoiloiPayload.mjs` — **dùng chung với `github:new`** |
| Luật thuần (kế hoạch cây, danh tính) | `scripts/githubKhoiloi.mts` |
| Lượt phát hành | `scripts/deployGithubKhoiloi.mts` |
| Kiểm chứng | `npm run verify:github-deploy` — 35 phép kiểm, thuần |

**Một nguồn sự thật cho「gói gồm những tệp nào」.** Lượt DỰNG và lượt PHÁT HÀNH đọc chung
`khoiloiPayload.mjs`; hai bản chép của cùng một danh sách là hẹn ngày một kho vừa phát hành khác
một kho vừa dựng, mà cả hai lượt đều báo xanh.

**Bytes lấy từ blob `HEAD`, không từ cây làm việc.** Hai lý do, và cả hai đều đã cắn:
`core.autocrlf` trên Windows làm cây làm việc mang CRLF trong khi blob mang LF — lượt dựng cũ có
`git add` dọn hộ, còn lượt phát hành đẩy thẳng qua API thì không, nên chép từ cây làm việc là
**mọi tệp đều「đã đổi」ở mọi lượt**. Và kho này thường có vài phiên cùng làm, nên cây làm việc có
thể đang mang một nửa tính năng chưa xong — đẩy thứ ấy lên kho CÔNG KHAI của người khác là chuyện
không rút lại được. Việc dở chưa commit thì script **nói ra** rồi vẫn phát hành đúng HEAD.

**Không cần `git`, không cần `gh`, không clone.** Đẩy bằng Git Data API: tải blob → dựng cây →
MỘT commit → nhích `refs/heads/<nhánh>` → **đọc lại ref để nghiệm thu**. Chìa duy nhất là chính
PAT đã nằm trong sổ. Nhánh đọc từ `default_branch` chứ không ghim `main`.

**Chỉ đẩy tệp đã đổi.** SHA blob tính dưới máy (`gitBlobSha`, băm đúng lối git:
`sha1("blob <len>\0" + nội dung)`), mà cây kho trả sha sẵn — nên phép so không tốn một byte tải
về, và kho đã đúng bản thì **không commit nào được tạo ra**. Đây không phải chuyện thẩm mỹ: mỗi
commit là một dấu chân với GitHub, thứ mà cả §7 sinh ra để đếm dè sẻn.

### Ba hàng rào

1. **Không biết `WORKER_ID` thì KHÔNG phát hành kho ấy.** Sổ trước, tệp workflow trong kho sau, và
   không có nước thứ ba — bản mẫu mang sẵn `WORKER_ID: github-khoiloi`, nên một nhánh「thôi dùng
   mặc định」là đẩy một kho về trùng id với khôi lỗi khác đang trực. Sổ và kho khai lệch nhau thì
   script ghi theo SỔ và **nói ra** trên bảng tổng kết.
2. **Ranh giới XOÁ hẹp.** Chỉ tệp dưới `scripts/` và `src/` mới bị xoá khi gói không còn chúng.
   `.github/heartbeat.txt` là của vòng nuôi kho (§7) — xoá nó là phá đúng thứ giữ cho lịch khỏi bị
   tắt, và triệu chứng hiện ra ba tuần sau. Có ca riêng trong script kiểm chứng.
3. **Cây bị GitHub cắt bớt (`truncated`) thì DỪNG.** Cây cắt dở làm tệp không thấy trông y như tệp
   chưa có, nên phép XOÁ đọc thiếu. Gói có 20 tệp nên gần như không thể xảy ra — mà "gần như" thì
   vẫn phải có nhánh, vì hậu quả là xoá nhầm.

### Có hiệu lực khi nào

**Tối đa ~4 giờ.** Lượt chạy Actions đang chạy vẫn dùng mã nó đã `checkout` lúc bắt đầu; bản mới
lên ở lượt kế. Script **cố ý không huỷ lượt đang chạy**: huỷ là cắt ngang đàn đang cày, nhịp tim
tắt, `reapStaleJobs` kết liễu chúng thành `failed` sau 3 phút — mất trọn một vòng của một đạo hữu
nào đó, không phải của người đang gõ lệnh. Cùng luật với hàng rào 2 của §8.

### Lỗi hay gặp nhất

**PAT thiếu scope `workflow`** → GitHub trả **422** ở đúng bước đẩy, và chỉ khi lượt ấy có đụng
`.github/workflows/`. Một lượt chỉ đổi `scripts/worker.mjs` thì không cần scope ấy — nên cùng một
PAT có thể phát hành được hôm nay và hỏng ở lượt sau, khi bản mẫu workflow đổi. Dán lại PAT đủ
scope ở tab Kho GitHub → Sửa kho.
