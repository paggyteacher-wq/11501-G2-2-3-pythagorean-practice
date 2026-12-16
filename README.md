# 《畢氏幾何工坊：直角三角形密碼》互動教學網站（28 分鐘正式版）

針對台灣國中八年級上學期第二章（畢氏定理與平方根應用）設計的 28 分鐘互動教學網站，採純前端零建置架構，可直接發布至 **GitHub Pages** 或於本機雙擊 `index.html` 離線執行。

## 專案結構

```text
pythagorean-workshop/
├── index.html          # 主頁面與無障礙 UI 結構
├── .nojekyll           # 略過 Jekyll 建置，加速 GitHub Pages 部署
├── css/
│   └── styles.css      # 響應式樣式與列印報表專用排版
└── js/
    ├── sound.js        # 零依賴 Web Audio API 音效模組（含靜音開關）
    ├── questions.js    # 完整 17 題題庫、兩層漸進提示與智慧錯答規則
    ├── svg-renderer.js # 互動 SVG 幾何引擎（座標拉線、梯子物理滑桿、摺紙、三向紙盒展開、BOSS 三關）
    ├── remedial.js     # 三大互動迷思急救站（面積塊減法、旋轉羅盤＋直角雷射、平方數拆解轉盤）
    └── app.js          # 流程引擎、28 分鐘計時器、彩帶慶祝、教師儀表板與 CSV/列印報表匯出
```

## 教學流程與亮點（共 17 題）

1. **序幕｜跨越千年的直角密碼**：古埃及 3-4-5 結繩術、可互動驗證的 9+16=25 面積流動動畫、《周髀算經》對照。
2. **第一階段｜基礎暖身與斜邊偵測（8 題）**：點擊直角對面斜邊（觸控加寬熱區）→ 畢氏數、旋轉求股、最簡根式、等腰直角、雙重直角三角形。
3. **動態插入｜迷思急救站（3 大互動實驗室）**：
   - **急救站 A（求股誤用加法）**：25 格大正方形扣除 9 格的面積塊減法驗證器。
   - **急救站 B（找錯斜邊）**：手動旋轉羅盤 ＋ 發射直角雷射線鎖定斜邊。
   - **急救站 C（忘記開根號／未化簡）**：平方數因數拆解轉盤。
4. **第二階段｜空間與座標大挑戰（6 題）**：互動拉出座標水平/垂直股、梯子下滑物理滑桿、旗桿測量、長方形摺紙切換、長方體三種展開面最短路徑比較。
5. **隱藏關卡｜歐幾里得終極試煉（BOSS 3 題）**：斜邊上的高（等面積雙視角）、畢氏樹三半圓面積對照、畢氏蝸牛殼（可逐層展開至第 8 個）。
6. **教師端儀表板**：即時追蹤迷思分佈、各階段耗時、作答明細、體驗任一關卡／急救站，並支援 **CSV 報表下載（Excel 相容 UTF-8 BOM）** 與 **列印診斷報表**。

---

## 發布到 GitHub Pages 步驟

### 方法一：直接用瀏覽器上傳（最簡單，不需安裝 Git）
1. 登入 GitHub，點擊右上角 **`+` → `New repository`**。
2. 輸入專案名稱（例如 `pythagorean-workshop`），設為 **Public**，點擊 **`Create repository`**。
3. 點擊頁面中的 **`uploading an existing file`**。
4. 將 `pythagorean-workshop` 資料夾內的 **所有檔案與資料夾**（`index.html`、`.nojekyll`、`README.md`、`css/`、`js/`）一起拖曳進去，點擊 **`Commit changes`**。
5. 進入該專案的 **`Settings` → 左側 `Pages`**。
6. 在 **Build and deployment → Source** 選 **`Deploy from a branch`**，Branch 選 **`main`**、資料夾選 **`/ (root)`**，按 **`Save`**。
7. 等待約 1～2 分鐘，上方即會出現公開網址：`https://你的帳號.github.io/pythagorean-workshop/`！

### 方法二：使用 Git 指令推送
```bash
cd pythagorean-workshop
git init
git add .
git commit -m "Initial release: Pythagorean Workshop 28-min interactive web app"
git branch -M main
git remote add origin https://github.com/你的帳號/pythagorean-workshop.git
git push -u origin main
```
接著一樣至專案 **`Settings` → `Pages`** 開啟 `main` / `/ (root)` 即可。
