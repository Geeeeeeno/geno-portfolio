/*
  作品の更新日（ここだけ直せば、トップのWorksカードと自己紹介ページの両方に反映されます）
  - updated: "YYYY-MM-DD"（日本時間）。確かめられない日付は書かずに null にすると表示しません。
  - 根拠: 各アプリの本番デプロイ日（2026-10-22 以前は Vercel、2026-10-31 から Cloudflare Pages）、またはこのリポジトリの git 履歴。
  - newDays: 更新日からこの日数のあいだ「NEW」ラベルを出します。
*/
window.GENO_WORKS = {
  newDays: 10,
  works: {
    "orica-maker": { title: "オリカメーカー",           cat: "オリカ",     url: "https://orica-maker.pages.dev/",         updated: "2026-10-22" }, // Vercel本番 2026-10-22 09:48
    "orica-9":     { title: "私を構成する9枚（オリカ）", cat: "オリカ",     url: "https://orica-9.pages.dev/",             updated: "2026-10-22" }, // Vercel本番 2026-10-22 09:48
    "ohire":            { title: "Ohire",                    cat: "Webサービス", url: "https://ohire.pages.dev/",                updated: "2026-12-29" }, // Cloudflare Pages 本番 2026-12-29
    "homekotoba-gacha": { title: "褒め言葉ガチャ",           cat: "Webサービス", url: "https://homekotoba-gacha.pages.dev/",            updated: "2026-12-28" }, // Cloudflare Pages 本番 2026-12-28
    "topic-cards":      { title: "1on1の話題カード",         cat: "Webサービス", url: "https://topic-cards.geno-orica.workers.dev/",    updated: "2026-12-28" }, // Cloudflare Workers 本番 2026-12-28
    "my-nine":          { title: "わたしの9選",              cat: "Webサービス", url: "https://my-9sen.pages.dev/",                     updated: "2026-12-29" }, // Cloudflare Pages 本番 2026-12-29
    "noise-city":       { title: "NOISE CITY",               cat: "ゲーム",      url: "https://noise-city.pages.dev/",                  updated: "2026-12-28" }, // Cloudflare Pages 本番 2026-12-28
  }
};
