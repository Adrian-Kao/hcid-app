# 做伙來溫動

依 [Figma 原型 v2](https://www.figma.com/design/5mlyryhznlR5f6kUrJLP1J/115-1_HCID?node-id=185-335) 開發的 React 手機網頁。用 TypeScript、Vite、Motion for React 和 Noto Sans TC 建立可點選、可返回、可反覆操作的前端示範。手機採滿版，桌機預覽採 390 × 844 的設計尺寸。

## 執行與打包

建議使用 Node.js 22.12 以上版本。在專案根目錄執行下列指令，再開啟終端機顯示的網址。

```sh
npm ci
npm run dev
```

| 指令 | 用途 |
| --- | --- |
| `npm run build` | 執行 TypeScript 檢查及正式建置，輸出到 `dist/` |
| `npm run preview` | 在本機預覽上一步的建置 |
| `npm run standalone` | 把程式、圖片和字型包成 `dist/HCID-interactive.html`，可直接用瀏覽器開啟 |

若要同時保留兩種版本，先跑 `build`，再跑 `standalone`。前者會更新整個 `dist/`。

## 跟場長互動

- 首次開啟可以左右滑動看介紹、選擇運動，或按「略過」到首頁。點場長擊掌，或將他往旁邊拉再放開。鍵盤可以用 Tab 聚焦，再按 Enter 或空白鍵。
- 到「我的運動 → 場長的表情圖鑑」可切換九款造型。點選同一個表情會重播動作。
- 「我的運動 → 設定與說明」能關閉首頁提醒、減少動態效果、重看介紹及模擬連線中斷。動畫也會遵循裝置的減少動態效果設定。
- 在付款的 2.6 秒中，場長先舉 GO 板夾衝刺，再停下來核對清單。付款結果會接續對應的成功或重試畫面。

## 主要示範流程

| 情境 | 操作與預期結果 |
| --- | --- |
| 找場館 | 首頁點「搜尋場館或運動」，可從 12 間示範場館中依行政區、運動、日期、時段、空位篩選。點搜尋欄可看最近搜尋、熱門選項或使用示範位置。進入場館可看相簿、交通、評價並收藏。 |
| 選時段 | 預設為大安運動中心週三 12/16 羽球，時段涵蓋 12/14 至 12/27 的 08:00–22:00。點 18:00 會遇到最後一場剛被訂走，19:00 示範額滿，20:00 可直接付款，21:00 可試連續兩小時。 |
| 付款 | 可用示範信用卡、套用優惠券、改到場付或保留稍後付款。LINE Pay 示範付款失敗與更換付款方式。已訂的場地與已報名的課程會檢查時段衝突。 |
| 候補 | 選額滿場次後加入候補。留在候補清單約 8 秒會收到通知，點通知可付款。若停留在模擬鎖定畫面約 10 秒，會快轉至 15 分鐘保留期限結束。 |
| 我的預約 | 查看不同場次、入場碼、改期、轉讓、續打或取消。到「我的運動 → 付款與退款」可檢查交易與模擬退款入帳。 |
| 揪團 | 預約成功後選「是」，設定人數、均分或請客。點分享選項可預覽同伴收到的邀請，回覆參加或提議改期。團主可管理成員、代付、查看邀請與分帳紀錄，或取消揪團。 |
| 課程 | 首頁「找課程」有 14 門示範課程，可查看師資、難度、費用和用品。額滿的晚間瑜伽可開啟通知，約 12 秒後模擬釋出名額。報名後可從「我的預約」取消。 |
| 個人資料 | 「我的運動 → 管理帳號」可編輯暱稱、常去地點、運動偏好和示範卡。手機登入請用預填號碼與示範驗證碼 `121620`。 |
| 運動與成就 | 到「運動紀錄與統計」調整每週次數、新增或移除紀錄。完成首次場地預約、連續四週運動、成功揪滿五團、達成月目標時可分別解鎖獎章。初始資料加一筆 12/23 紀錄即可體驗連續四週獎章。 |

可用網址片段直接開啟畫面，例如 `#F1-1` 首頁、`#mascot` 表情圖鑑、`#F1-1e` 空白預約、`#F1-3s` 付款中斷情境、`#F2-3` 候補通知、`#network` 模擬離線。獨立預覽特殊情境時請用新分頁。

## 資料及示範限制

純前端，無資料庫、後端或 API 金鑰。日期固定於原型的 2026 年 12 月。預設帶入一筆範例場地預約，首次實際操作的預約會替換這筆範例，之後可累積多筆交易。一次保留一個進行中的揪團。

同一分頁的互動紀錄放在 React 狀態及 `sessionStorage`。重新整理可接續，關閉後從新的空白分頁重新開啟即可重玩。保持登入設定只在 `localStorage` 記住示範登入方式或已關閉，沒有密碼或完整手機號碼。若瀏覽器停用儲存功能，資料只保留在記憶體。

登入、定位、場館庫存、價格、評價、付款、退款、通知、行事曆、轉讓和分享均為示範。沒有讀取 GPS、發送訊息、實際扣款或預約。入場碼不能核銷，邀請連結可在相同環境預覽，團員資料不會跨裝置同步。

## 程式與素材

- `src/main.tsx` 管理路由、彈窗和分頁狀態。`ui.tsx` 與 `global.css` 定義共用介面。
- `src/Companion.tsx`、`Mascot.tsx`、`mascot.css` 負責場長的互動、動作和場景。直接使用 [Figma 場長元件 57:386](https://www.figma.com/design/5mlyryhznlR5f6kUrJLP1J/115-1_HCID?node-id=57-386) 的九張透明 PNG。以原圖比例指定手勢、火焰等局部遮罩及旋轉支點，配合點按、拖曳回彈和狀態切換保留原稿的筆觸與造型。
- `src/Explore.tsx`、`Slots.tsx`、`VenueDetail.tsx`、`CourseDiscovery.tsx` 管理探索與選課，示範資料來自 `venueData.ts`、`courses.ts`、`schedule.ts`。
- `src/Checkout.tsx`、`Bookings.tsx`、`Wallet.tsx` 和 `payments.ts` 處理保留、付款與紀錄。`Groups.tsx`、`GroupSetup.tsx`、`GroupManage.tsx` 和 `groupState.ts` 處理揪團。
- `src/Profile.tsx`、`ActivityPages.tsx` 和 `personalData.ts` 管理帳號、運動與成就。`Asset.tsx` 和 `scripts/standalone.mjs` 處理單檔版素材。

場館與課程照片為 Unsplash 示意圖，與個別場館實景無關。照片來源為[羽球場（Palak Pitroda）](https://unsplash.com/photos/empty-indoor-badminton-courts-with-blue-flooring-AILEpOyczIk)、[泳池（Thomas Rodriguez）](https://unsplash.com/photos/indoor-swimming-pool-with-starting-blocks-x1hSUaG3ZNo)、[瑜伽教室（eran design）](https://unsplash.com/photos/modern-yoga-studio-with-mats-and-exercise-balls-A2gCxqX9bsI)、[桌球桌（Mario de Zafra）](https://unsplash.com/photos/photography-of-blue-table-tennis-inside-a-room-HiJjgJ7fmbc)、[健身房（Stefan Vibes）](https://unsplash.com/photos/gym-interior-with-exercise-machines-MLVnEb4OtZo)。
