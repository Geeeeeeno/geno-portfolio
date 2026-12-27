window.__ASSETS={"back-ygo.jpg":"a/back-ygo.12d48ed62e.jpg","back-c.svg":"a/back-c.85763c9d2e.svg","fonts/textb-x2.woff2":"a/fonts/textb-x2.c5d5a4bba5.woff2","fonts/name-x5.woff2":"a/fonts/name-x5.1943bbbd7c.woff2","fonts/name-core.woff2":"a/fonts/name-core.a683a8c435.woff2","fonts/textb-x3.woff2":"a/fonts/textb-x3.a9ccce8005.woff2","fonts/num.woff2":"a/fonts/num.991914b51c.woff2","fonts/name-x2.woff2":"a/fonts/name-x2.a9f56be5b2.woff2","fonts/text-core.woff2":"a/fonts/text-core.8eaac9ad79.woff2","fonts/text-x4.woff2":"a/fonts/text-x4.2c6f598b94.woff2","fonts/textb-core.woff2":"a/fonts/textb-core.d5c68a5808.woff2","fonts/text-x2.woff2":"a/fonts/text-x2.ccea7e5d06.woff2","fonts/textb-x5.woff2":"a/fonts/textb-x5.62c389a5b3.woff2","fonts/textb-x0.woff2":"a/fonts/textb-x0.f16e629e8d.woff2","fonts/text-x0.woff2":"a/fonts/text-x0.6059e84868.woff2","fonts/textb-x4.woff2":"a/fonts/textb-x4.974e58fe99.woff2","fonts/text-x5.woff2":"a/fonts/text-x5.d523434019.woff2","fonts/text-x1.woff2":"a/fonts/text-x1.592e1e9b94.woff2","fonts/textb-x1.woff2":"a/fonts/textb-x1.31b075dfe6.woff2","fonts/name-x0.woff2":"a/fonts/name-x0.71ee2e5480.woff2","fonts/name-x1.woff2":"a/fonts/name-x1.ccd3155980.woff2","fonts/name-x3.woff2":"a/fonts/name-x3.ce2e925d28.woff2","fonts/text-x3.woff2":"a/fonts/text-x3.ba90ac5008.woff2","fonts/name-x4.woff2":"a/fonts/name-x4.a43d081800.woff2"};
/* engine.js */
/* config.js */
/* サイトの公開URL（build.py が書き換える） */
(function () {
  const O = (window.Orica = window.Orica || {});
  O.config = {
    hashtag: 'オリカメーカー',
    sites: {
      maker: { title: 'オリカメーカー', short: 'オリカを作る', url: 'https://orica-maker.pages.dev/' },
      pack: { title: 'パック開封（本物カード版）', short: 'パックを開ける', url: 'https://orica-pack.pages.dev/' },
      nine: { title: '私を構成する9枚（オリカ版）', short: '構成する9枚', url: 'https://orica-9.pages.dev/' },
      real9: { title: '私を構成する9枚（本物カード版）', short: '本物カードで9枚', url: 'https://orica-real9.pages.dev/' },
    },
    rarities: 'https://orica-maker.pages.dev/rarities.html',
  };
  // 公開用のファイル名（build.py が中身のハッシュ入りの名前にする。window.__ASSETS が無い開発中はそのまま）
  O.asset = (p) => (window.__ASSETS && window.__ASSETS[p]) || p;
})();

/* rng.js */
/* 乱数ユーティリティ：入力文字列をハッシュして種にする（同じ入力 → 同じ結果） */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});

  // cyrb128: 文字列 → 128bit ハッシュ（4つの32bit整数）
  function cyrb128(str) {
    let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
    for (let i = 0, k; i < str.length; i++) {
      k = str.charCodeAt(i);
      h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
      h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
      h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
      h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
    }
    h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
    h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
    h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
    h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
    h1 ^= h2 ^ h3 ^ h4; h2 ^= h1; h3 ^= h1; h4 ^= h1;
    return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
  }

  // sfc32: 高速で質の良い32bit PRNG
  function sfc32(a, b, c, d) {
    return function () {
      a |= 0; b |= 0; c |= 0; d |= 0;
      const t = (((a + b) | 0) + d) | 0;
      d = (d + 1) | 0;
      a = b ^ (b >>> 9);
      b = (c + (c << 3)) | 0;
      c = (c << 21) | (c >>> 11);
      c = (c + t) | 0;
      return (t >>> 0) / 4294967296;
    };
  }

  function wrap(r) {
    const api = {
      next: r,
      float: (a = 0, b = 1) => a + (b - a) * r(),
      int: (a, b) => a + Math.floor(r() * (b - a + 1)),
      pick: (arr) => arr[Math.floor(r() * arr.length)],
      chance: (p) => r() < p,
      // entries: [[value, weight], ...]
      weighted(entries) {
        let total = 0;
        for (const e of entries) total += Math.max(0, e[1]);
        let x = r() * total;
        for (const e of entries) {
          x -= Math.max(0, e[1]);
          if (x < 0) return e[0];
        }
        return entries[entries.length - 1][0];
      },
      shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(r() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      },
    };
    return api;
  }

  function create(str) {
    const s = cyrb128(String(str));
    const r = sfc32(s[0], s[1], s[2], s[3]);
    for (let i = 0; i < 15; i++) r();
    return wrap(r);
  }

  // パック抽選用：暗号論的乱数（毎回変わる）
  function secureFloat() {
    if (window.crypto && window.crypto.getRandomValues) {
      const u = new Uint32Array(1);
      window.crypto.getRandomValues(u);
      return u[0] / 4294967296;
    }
    return Math.random();
  }

  function hashHex(str) {
    return cyrb128(String(str))[0].toString(16).padStart(8, '0');
  }

  O.rng = { cyrb128, sfc32, create, secureFloat, hashHex };
})();

/* data.js */
/* カードを作るための部品データ（属性・種族・定型文・レアリティ表） */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});

  const ATTRIBUTES = {
    dark:   { id: 'dark',   kanji: '闇', label: '闇属性', color: '#6a2c9c', palette: ['#12061f', '#3d1462', '#8e3fd0', '#ff5fd2', '#c9a6ff'] },
    light:  { id: 'light',  kanji: '光', label: '光属性', color: '#d9a400', palette: ['#2e2104', '#a8780a', '#f0c24a', '#fff2c0', '#ff9f43'] },
    earth:  { id: 'earth',  kanji: '地', label: '地属性', color: '#7a5230', palette: ['#21160d', '#6b4523', '#b8874f', '#9fc35a', '#f0d9a8'] },
    water:  { id: 'water',  kanji: '水', label: '水属性', color: '#1f6fc0', palette: ['#03182e', '#0d4f8a', '#2fa8e0', '#a8ecff', '#5ef0d8'] },
    fire:   { id: 'fire',   kanji: '炎', label: '炎属性', color: '#d0361a', palette: ['#2a0500', '#9c1a08', '#ff5a1f', '#ffd23f', '#ff9a6b'] },
    wind:   { id: 'wind',   kanji: '風', label: '風属性', color: '#2b9a5a', palette: ['#06261b', '#1d6e48', '#4fd18c', '#d8fff0', '#9be8ff'] },
    divine: { id: 'divine', kanji: '神', label: '神属性', color: '#b8860b', palette: ['#2a1a00', '#8a6206', '#e8b923', '#fff3c4', '#ffffff'] },
  };

  // 種族と、なじみやすい属性
  const RACES = [
    { name: 'ドラゴン族',   attrs: ['dark', 'light', 'fire', 'wind'], suffix: ['ドラゴン', '竜王', 'ワイバーン'] },
    { name: '魔法使い族',   attrs: ['dark', 'light'], suffix: ['マジシャン', 'ウィザード', 'ソーサラー', '魔導師'] },
    { name: '戦士族',       attrs: ['earth', 'light', 'fire'], suffix: ['ナイト', '剣士', 'ブレイバー', 'ソルジャー'] },
    { name: '獣戦士族',     attrs: ['earth', 'fire'], suffix: ['ビーストウォリアー', '獣闘士', 'ガーディアン'] },
    { name: '獣族',         attrs: ['earth', 'wind'], suffix: ['ビースト', 'ウルフ', 'キャット'] },
    { name: '鳥獣族',       attrs: ['wind'], suffix: ['フェニックス', 'グリフォン', 'ホーク'] },
    { name: '悪魔族',       attrs: ['dark'], suffix: ['デーモン', '魔王', 'デビル'] },
    { name: '天使族',       attrs: ['light'], suffix: ['エンジェル', '大天使', 'セラフ'] },
    { name: '昆虫族',       attrs: ['earth', 'wind'], suffix: ['ビートル', 'インセクト', 'マンティス'] },
    { name: '恐竜族',       attrs: ['earth', 'fire'], suffix: ['レックス', 'ザウルス'] },
    { name: '海竜族',       attrs: ['water'], suffix: ['リヴァイアサン', 'シーサーペント'] },
    { name: '魚族',         attrs: ['water'], suffix: ['シャーク', 'フィッシュ'] },
    { name: '水族',         attrs: ['water'], suffix: ['アクア', 'ウンディーネ', 'マーメイド'] },
    { name: '炎族',         attrs: ['fire'], suffix: ['フレイム', 'イフリート', 'ブレイズ'] },
    { name: '雷族',         attrs: ['light', 'wind'], suffix: ['サンダー', 'ボルト', 'スパーク'] },
    { name: '岩石族',       attrs: ['earth'], suffix: ['ゴーレム', 'ロック', 'ジャイアント'] },
    { name: '植物族',       attrs: ['earth', 'wind'], suffix: ['ローズ', 'フラワー', 'ドライアド'] },
    { name: '機械族',       attrs: ['earth', 'dark', 'light'], suffix: ['マシン', 'ギア', 'ロボ', 'キャノン'] },
    { name: 'サイキック族', attrs: ['light', 'dark'], suffix: ['サイキッカー', 'エスパー'] },
    { name: 'サイバース族', attrs: ['dark', 'light'], suffix: ['コード', 'プロトコル', 'サイバース'] },
    { name: 'アンデット族', attrs: ['dark'], suffix: ['ゾンビ', 'リッチ', 'ファントム'] },
    { name: '幻竜族',       attrs: ['light', 'water'], suffix: ['ミラージュ', '幻竜'] },
  ];
  const DIVINE_RACE = { name: '幻神獣族', attrs: ['divine'], suffix: ['ゴッド', '神', '神竜'] };

  // プロフィール・名前のキーワード → 属性／種族への寄与とネタ文
  const KEYWORDS = [
    { words: ['ゲーム', 'げーむ', 'game', 'ゲーマー', 'gamer', 'ガチャ', 'switch', 'steam', 'eスポ'], attr: { dark: 40 }, race: { 'サイバース族': 40, '機械族': 15 },
      neta: ['相手は「あと1戦だけ」と宣言し、デュエルを続行しなければならない', '自分はセーブしてから、デッキから１枚ドローする', 'このカードのガチャ運によって、攻撃力は0から5000の間で変動する（気がする）'] },
    { words: ['料理', '料理人', 'ごはん', 'ご飯', '自炊', 'cook', 'グルメ', '飯', 'カレー', 'ラーメン', 'パン'], attr: { fire: 40 }, race: { '植物族': 20, '獣戦士族': 20, '炎族': 20 },
      neta: ['自分は夜食を１つ選んで作り、ライフポイントを500回復する', '相手は{N}の作ったまかないを完食するまでバトルフェイズに入れない', '自分フィールドに「おかわりトークン」１体を特殊召喚する'] },
    { words: ['夜', '深夜', '夜ふかし', '夜更かし', 'よふかし', 'night', '徹夜', '不眠', '月'], attr: { dark: 45 }, race: { 'アンデット族': 30, '悪魔族': 20 },
      neta: ['深夜０時を過ぎている場合、このカードの攻撃力は倍になる', '{N}は「もう寝る」と宣言した後も１時間はフィールドに残り続ける', '相手は朝になるまでこのカードを効果の対象にできない'] },
    { words: ['朝', '早起き', '太陽', '光', 'sun', '晴れ', '朝活'], attr: { light: 45 }, race: { '天使族': 30 },
      neta: ['自分は朝活を１つ達成し、デッキから１枚ドローする', '相手は二度寝するまで魔法カードを発動できない'] },
    { words: ['海', '水', '魚', '釣り', '泳', 'サウナ', '温泉', 'ocean', 'sea'], attr: { water: 45 }, race: { '魚族': 25, '海竜族': 20, '水族': 20 },
      neta: ['自分はサウナで整い、このカードの守備力を1000アップする', '相手フィールドのモンスターを全て水風呂に入れる（ターン終了時まで攻撃できない）'] },
    { words: ['山', '登山', '筋トレ', '筋肉', 'ジム', 'マッチョ', '石', 'キャンプ'], attr: { earth: 45 }, race: { '戦士族': 25, '岩石族': 25, '獣戦士族': 15 },
      neta: ['自分はスクワットを10回行い、このカードの攻撃力を1000アップする', '{N}はプロテインを飲んだターン、戦闘では破壊されない'] },
    { words: ['旅', '旅行', '風', '空', '飛行機', '鳥', 'trip', 'travel', '自転車', 'バイク'], attr: { wind: 45 }, race: { '鳥獣族': 35 },
      neta: ['自分は行ったことのない街を１つ宣言し、このカードをそこへ飛ばす', '相手は{N}のお土産を受け取るまで攻撃宣言できない'] },
    { words: ['猫', 'ねこ', 'ネコ', 'cat', '犬', 'いぬ', 'イヌ', 'dog', 'ペット'], attr: { earth: 25, light: 10 }, race: { '獣族': 50 },
      neta: ['相手はこのカードをもふもふしなければ、ターンを終了できない', 'このカードがキーボードの上に乗っている限り、お互いに作業できない'] },
    { words: ['エンジニア', 'プログラ', 'コード', 'code', 'ai', '開発', 'dev', 'engineer', 'python', 'js', 'バグ'], attr: { light: 20, dark: 20 }, race: { 'サイバース族': 45, '機械族': 30 },
      neta: ['相手フィールドのモンスター１体を選び、そのバグを本番環境にデプロイする', '自分は「動いたからヨシ」と宣言し、このターンのエラーを全て無効にする', '{N}がコミットに成功した場合、デッキから１枚ドローする'] },
    { words: ['絵', 'イラスト', '漫画', 'マンガ', 'アニメ', 'art', '描', 'デザイン', '写真'], attr: { light: 30 }, race: { '魔法使い族': 45 },
      neta: ['自分は相手の似顔絵を描き、相手が笑った場合そのモンスターのコントロールを得る', '{N}の締切が近い限り、このカードの攻撃力は500アップし続ける'] },
    { words: ['音楽', '歌', 'バンド', 'ライブ', 'music', 'ギター', 'ピアノ', 'dj'], attr: { wind: 25, light: 15 }, race: { '雷族': 35, '天使族': 15 },
      neta: ['自分は好きな曲を１曲歌い切る。歌い終わるまで相手は効果を発動できない', '相手フィールドのモンスターは全て{N}のライブのファンになる'] },
    { words: ['酒', 'ビール', 'ワイン', '日本酒', '飲み'], attr: { water: 35 }, race: { '水族': 35 },
      neta: ['自分は「とりあえず生」と宣言し、ライフポイントを800回復する', '相手は二次会に参加するまでエンドフェイズに移行できない'] },
    { words: ['推し', '恋', 'アイドル', '愛', 'love'], attr: { light: 35 }, race: { '天使族': 40 },
      neta: ['自分は推しの尊さを３分間語る。その間、相手はドローできない', '{N}の推しが配信している間、このカードは破壊されない'] },
    { words: ['神', 'god', '神絵師', '最強', '伝説'], attr: { divine: 25 }, race: {},
      neta: ['このカードを見た全てのプレイヤーは「神」と言わなければならない', 'このカードはあらゆる「いいね」を受け付ける'] },
  ];

  const ATTR_PREFIX = {
    dark: ['暗黒の', '漆黒の', '冥界の', '深淵の', '夜闇の'],
    light: ['聖光の', '輝ける', '白銀の', '光輝の', '天翔る'],
    earth: ['大地の', '鋼鉄の', '不動の', '岩窟の', '荒野の'],
    water: ['深海の', '氷結の', '蒼き', '潮騒の', '水晶の'],
    fire: ['灼熱の', '紅蓮の', '爆炎の', '炎獄の', '熱血の'],
    wind: ['疾風の', '旋風の', '天空の', '翠嵐の', '気まぐれな'],
    divine: ['創世の', '天上の', '絶対なる', '万象の'],
  };

  // カードの種類（おまかせ時の重み）。frame は色分けのキー。
  const KINDS = [
    { id: 'effect',   label: '効果モンスター',     short: '効果',       weight: 26, levels: [1, 10], monster: true },
    { id: 'normal',   label: '通常モンスター',     short: '通常',       weight: 8,  levels: [1, 8],  monster: true },
    { id: 'fusion',   label: '融合モンスター',     short: '融合',       weight: 8,  levels: [5, 12], monster: true },
    { id: 'ritual',   label: '儀式モンスター',     short: '儀式',       weight: 6,  levels: [4, 12], monster: true },
    { id: 'synchro',  label: 'シンクロモンスター', short: 'シンクロ',   weight: 8,  levels: [4, 12], monster: true },
    { id: 'xyz',      label: 'エクシーズモンスター', short: 'エクシーズ', weight: 8, levels: [2, 12], monster: true },
    { id: 'link',     label: 'リンクモンスター',   short: 'リンク',     weight: 8,  levels: [1, 5],  monster: true },
    { id: 'pendulum', label: 'ペンデュラムモンスター', short: 'ペンデュラム', weight: 7, levels: [1, 10], monster: true },
    { id: 'spell',    label: '魔法カード',         short: '魔法',       weight: 10, monster: false },
    { id: 'trap',     label: '罠カード',           short: '罠',         weight: 8,  monster: false },
    { id: 'token',    label: 'トークン',           short: 'トークン',   weight: 3,  levels: [1, 4],  monster: true },
  ];
  // 「全種類を一気に作る」の並び
  const ALL_KINDS_ORDER = ['effect', 'normal', 'fusion', 'ritual', 'synchro', 'xyz', 'link', 'pendulum', 'spell', 'trap', 'token'];

  const SPELL_TYPES = [
    { id: 'normal', label: '通常魔法', icon: null, weight: 4 },
    { id: 'quick', label: '速攻魔法', icon: 'quick', weight: 3 },
    { id: 'continuous', label: '永続魔法', icon: 'continuous', weight: 2 },
    { id: 'equip', label: '装備魔法', icon: 'equip', weight: 2 },
    { id: 'field', label: 'フィールド魔法', icon: 'field', weight: 2 },
    { id: 'ritual', label: '儀式魔法', icon: 'ritual', weight: 1 },
  ];
  const TRAP_TYPES = [
    { id: 'normal', label: '通常罠', icon: null, weight: 4 },
    { id: 'continuous', label: '永続罠', icon: 'continuous', weight: 3 },
    { id: 'counter', label: 'カウンター罠', icon: 'counter', weight: 2 },
  ];
  // 種類アイコン（24x24 の SVG パス。DOM と canvas で共通）
  const ICONS = {
    quick: { d: 'M13.5 2 L4.5 13.5 H11 L9.5 22 L19.5 9.5 H13 Z', fill: true },
    continuous: { d: 'M6.5 8 a4 4 0 1 0 0 8 c2.2 0 3.4-1.6 5.5-4 s3.3-4 5.5-4 a4 4 0 1 1 0 8 c-2.2 0-3.4-1.6-5.5-4 S8.7 8 6.5 8 z', fill: false },
    equip: { d: 'M10 3 h4 v7 h7 v4 h-7 v7 h-4 v-7 H3 v-4 h7 z', fill: true },
    field: { d: 'M12 2 L14.6 9.4 L22 12 L14.6 14.6 L12 22 L9.4 14.6 L2 12 L9.4 9.4 Z', fill: true },
    ritual: { d: 'M12 2 c1.2 4 6.5 6 6.5 12 a6.5 6.5 0 0 1-13 0 c0-3 2-5 3.2-7 c0.8 2 1.8 3.2 3.2 3.4 c-1-3 0-6 0.1-8.4 z', fill: true },
    counter: { d: 'M5 13 a7.5 7.5 0 1 0 2.6-6.4 M3.5 3.5 v5.5 h5.5', fill: false },
  };
  // 魔法の効果
  const SPELL_TEXT = {
    normal: ['デッキから「{N}」と名のついたモンスター１体を手札に加える。', '自分はデッキから２枚ドローする。その後、{N}の好きなものを１つ発表する。', 'フィールドのモンスターを全て破壊する。この効果は{N}が「えいっ」と言った時だけ適用される。'],
    quick: ['①：相手ターンでも発動できる。フィールドのカード１枚を選んで手札に戻す。その後、{N}は「間に合った！」と言う。', '①：自分フィールドのモンスター１体を選ぶ。そのモンスターの攻撃力はターン終了時まで{N}のテンション×200アップする。'],
    continuous: ['①：このカードが魔法＆罠ゾーンに存在する限り、自分フィールドの{RACE}モンスターの攻撃力は300アップする。②：１ターンに１度、{N}が深呼吸をした場合、自分はLPを500回復する。', '①：このカードが魔法＆罠ゾーンに存在する限り、お互いのプレイヤーは毎ターン{N}を１回褒めなければならない。'],
    equip: ['{RACE}モンスターにのみ装備可能。①：装備モンスターの攻撃力は800アップする。②：装備モンスターは{N}の応援によって、戦闘では破壊されない。', '①：装備モンスターの攻撃力・守備力は500アップする。装備モンスターは{N}のお気に入りの服を着ている扱いになる。'],
    field: ['①：フィールドの{ATTR}属性モンスターの攻撃力・守備力は300アップする。②：このカードがフィールドゾーンに存在する限り、フィールドは{N}の部屋として扱う。', '①：このカードの発動時の効果処理として、デッキから「{N}」モンスター１体を手札に加える。②：お互いのプレイヤーはこのフィールドで夜ふかしできる。'],
    ritual: ['「{N}の化身」の降臨に必要。①：自分の手札・フィールドから、レベルの合計が儀式召喚するモンスターと同じになるようにモンスターをリリースし、手札から儀式モンスター１体を儀式召喚する。', '儀式モンスターの降臨に必要。①：{N}が「いでよ！」と叫び、自分フィールドのモンスターをリリースして、手札から儀式モンスター１体を儀式召喚する。'],
  };
  const TRAP_TEXT = {
    normal: ['①：相手モンスターの攻撃宣言時に発動できる。その攻撃を無効にし、バトルフェイズを終了する。その後、{N}が「セーフ！」と言う。', '①：相手フィールドの表側表示モンスター１体を選んで発動できる。そのモンスターを破壊し、{N}はおやつを１つ食べる。'],
    continuous: ['①：このカードが魔法＆罠ゾーンに存在する限り、相手モンスターは{N}にしか攻撃できない。', '①：１ターンに１度、相手がカードを発動した時に発動できる。{N}はその様子を観察し、自分はデッキから１枚ドローする。'],
    counter: ['①：相手がモンスターの効果・魔法・罠カードを発動した時、LPを1000払って発動できる。その発動を無効にし破壊する。その後、{N}が「ちょっと待った！」と叫ぶ。', '①：相手がモンスターを特殊召喚する際に発動できる。それを無効にし、そのモンスターに{N}の自己紹介を聞かせる。'],
  };
  const SPELL_NAMES = ['{N}の秘策', '{N}式・{W}', '禁断の{N}', '{N}の夜ふかし', '{N}・フュージョン', '{W}する{N}', '{N}降臨の儀', '{N}の部屋', '{N}の決めゼリフ', 'まさかの{N}'];
  const TRAP_NAMES = ['{N}の落とし穴', '{N}・カウンター', 'ちょっと待った{N}', '{N}の結界', '{N}の逆襲', '{W}の{N}', '{N}バリア'];
  const SPELL_WORDS = ['全力', '奥義', '秘伝', '一撃', '神速', '起死回生', '大逆転'];
  const PEND_TEXT = ['①：１ターンに１度、自分のPゾーンに「{N}」が存在する場合に発動できる。自分はデッキから１枚ドローする。', '①：このカードがPゾーンに存在する限り、自分の{RACE}モンスターの攻撃力は300アップする。', '①：{N}が振り子のように揺れている間、相手はPスケールを変更できない。'];
  const LINK_DIRS = ['TL', 'T', 'TR', 'R', 'BR', 'B', 'BL', 'L'];
  const SUBTYPES = ['チューナー', 'リバース', 'スピリット', 'ユニオン', 'デュアル', 'トゥーン'];

  const TRIGGERS = [
    'このカードが召喚に成功した場合',
    'このカードが召喚・特殊召喚に成功した場合',
    'このカードが戦闘で相手モンスターを破壊した時',
    'このカードが墓地へ送られた場合',
    'このカードが相手に戦闘ダメージを与えた時',
    '相手ターンのスタンバイフェイズ',
    '{N}の誕生日のエンドフェイズ',
    '自分が「{N}」の名前を３回唱えた場合',
    '{N}がタイムラインに現れた場合',
  ];
  const COSTS = [
    '手札を１枚捨てて',
    'ライフポイントを1000払って',
    '自分の墓地のモンスター１体を除外して',
    '{N}の好きなものを１つ宣言して',
    '手札の「{N}」を相手に見せて',
  ];
  const ACTIONS = [
    'デッキから「{N}」と名のついたカード１枚を手札に加える',
    '相手フィールドのカード１枚を選んで破壊する',
    'このカードの攻撃力はターン終了時まで1000アップする',
    '自分はデッキから２枚ドローする',
    '相手フィールドの表側表示モンスター１体を選び、その効果をターン終了時まで無効にする',
    '自分の墓地からモンスター１体を選んで特殊召喚する',
    '相手に800ダメージを与える',
    '相手フィールドのモンスター１体を選んで持ち主の手札に戻す',
  ];
  const NETA_ACTIONS = [
    'お互いのプレイヤーは「{N}」の自己紹介を最後まで聞かなければならない',
    '相手は「{N}、天才！」と言ってからでなければ魔法カードを発動できない',
    'このターン、自分は定時で帰ることができる',
    '{N}のおすすめを１つ紹介する。相手が「いいね」と言った場合、自分はデッキから１枚ドローする',
    'このカードの攻撃力は、{N}の今日のテンション×100アップする',
    'フィールドのカードを全て{N}の好きな色に塗り替える（見た目だけ）',
    '相手は次のターン終了時まで、{N}を褒めなければモンスターを召喚できない',
    '{N}は昼寝をしてからこのカードを守備表示にする',
  ];
  const CONTINUOUS = [
    '相手は「{N}」を攻撃対象に選択できない',
    '自分フィールドの{RACE}モンスターの攻撃力は500アップする',
    'このカードは相手の効果では破壊されない',
    '相手はバトルフェイズ中に{N}の悪口を言えない',
    '{N}が笑っている限り、自分が受ける戦闘ダメージは０になる',
  ];
  const QUICK = [
    '相手がモンスターの効果を発動した時に発動できる。その発動を無効にし、相手に{N}の自撮りを見せる',
    '相手の魔法・罠カードの発動を無効にし、{N}が「ちょっと待って」と言う',
  ];
  const FLAVOR = [
    '{N}が{WHEN}に生み出したという{ADJ}の化身。その{THING}は{RUMOR}と言われている。',
    '{WHEN}になると現れる{ADJ}の戦士、{N}。{RUMOR}という噂が絶えない。',
    '{ADJ}の力を宿した{N}。{THING}を見た者は、{RUMOR}らしい。',
  ];
  const FLAVOR_WHEN = ['真夜中', '月曜の朝', '締切前夜', '給料日', '休日の昼下がり', '寝落ち寸前'];
  const FLAVOR_THING = ['笑顔', 'つぶやき', '眼差し', '寝ぐせ', '口ぐせ', '背中'];
  const FLAVOR_RUMOR = ['三日三晩トレンド入りした', '見た者を必ず元気にする', 'なぜか毎回バズる', 'デッキの一番上に戻ってくる', '世界を少しだけ優しくする'];
  const ADJ = { dark: '闇', light: '光', earth: '大地', water: '水', fire: '炎', wind: '風', divine: '神' };

  // ===== レアリティ（このアプリ独自の確率。weight は 1万分率。上ほど出やすい） =====
  // nameStyle: カード名の色 / art: イラスト加工 / fx: カード全体の加工 / frame: 枠 / desc: 一行説明
  const RARITIES = [
    { id: 'N',    name: 'ノーマル',                     abbr: 'N',    weight: 2843, nameStyle: 'plain',    art: 'none',      fx: 'none',       frame: 'base',       desc: '加工なしのいちばん基本のカード。' },
    { id: 'R',    name: 'レア',                         abbr: 'R',    weight: 1200, nameStyle: 'silver',   art: 'none',      fx: 'none',       frame: 'base',       desc: 'カード名が銀色に光る。' },
    { id: 'NP',   name: 'ノーマルパラレル',             abbr: 'NP',   weight: 900,  nameStyle: 'plain',    art: 'none',      fx: 'parallel',   frame: 'base',       desc: 'カード全体にうすいキラがかかる。' },
    { id: 'SR',   name: 'スーパーレア',                 abbr: 'SR',   weight: 700,  nameStyle: 'plain',    art: 'holo',      fx: 'none',       frame: 'base',       desc: 'イラストが虹色のホロになる。' },
    { id: 'UR',   name: 'ウルトラレア',                 abbr: 'UR',   weight: 500,  nameStyle: 'gold',     art: 'holo',      fx: 'none',       frame: 'base',       desc: '金色のカード名とホロのイラスト。' },
    { id: 'UP',   name: 'ウルトラパラレル',             abbr: 'UP',   weight: 400,  nameStyle: 'gold',     art: 'holo',      fx: 'parallel',   frame: 'base',       desc: 'ウルトラの仕様に、全体のパラレル加工が重なる。' },
    { id: 'SE',   name: 'シークレットレア',             abbr: 'SE',   weight: 350,  nameStyle: 'silver',   art: 'secret',    fx: 'none',       frame: 'base',       desc: '銀のカード名と、斜めの細かいキラのイラスト。' },
    { id: 'SP',   name: 'シークレットパラレル',         abbr: 'SP',   weight: 300,  nameStyle: 'silver',   art: 'secret',    fx: 'parallel',   frame: 'base',       desc: 'シークレットの仕様に、全体のパラレル加工が重なる。' },
    { id: 'SU',   name: 'シークレットウルトラ',         abbr: 'SU',   weight: 250,  nameStyle: 'gold',     art: 'prismdiag', fx: 'none',       frame: 'base',       desc: '金のカード名と、プリズマ風の菱形細工のイラスト。' },
    { id: 'GR',   name: 'ゴールドレア',                 abbr: 'GR',   weight: 240,  nameStyle: 'gold',     art: 'gold',      fx: 'sparkle',    frame: 'gold',       desc: '金色の枠と、金色がかったイラスト。' },
    { id: 'GSE',  name: 'ゴールドシークレットレア',     abbr: 'GSE',  weight: 220,  nameStyle: 'gold',     art: 'goldsecret', fx: 'sparkle',   frame: 'gold',       desc: '金枠に、金色の斜めキラのイラスト。' },
    { id: 'CR',   name: 'コレクターズレア',             abbr: 'CR',   weight: 200,  nameStyle: 'silver',   art: 'collector', fx: 'sparkle',    frame: 'base',       desc: '虹色の粒が浮かぶ、つぶつぶのホロ。' },
    { id: 'UL',   name: 'アルティメットレア（レリーフ）', abbr: 'UL', weight: 190,  nameStyle: 'gold',     art: 'relief',    fx: 'relief',     frame: 'base',       desc: '浮き彫りのような凹凸と、セピアの金色。' },
    { id: 'PLR',  name: 'プラチナレア',                 abbr: 'PLR',  weight: 180,  nameStyle: 'platinum', art: 'holo',      fx: 'sparkle',    frame: 'platinum',   desc: '白金の枠とカード名。' },
    { id: 'PLSE', name: 'プラチナシークレットレア',     abbr: 'PLSE', weight: 170,  nameStyle: 'platinum', art: 'secret',    fx: 'sparkle',    frame: 'platinum',   desc: '白金の枠に、斜めキラのイラスト。' },
    { id: 'MLR',  name: 'ミレニアムレア',               abbr: 'MLR',  weight: 160,  nameStyle: 'gold',     art: 'gold',      fx: 'millennium', frame: 'millennium', desc: '模様入りの金枠と、放射状の光。' },
    { id: 'MUR',  name: 'ミレニアムウルトラレア',       abbr: 'MUR',  weight: 150,  nameStyle: 'gold',     art: 'holo',      fx: 'millennium', frame: 'millennium', desc: 'ミレニアムの金枠に、ホロのイラスト。' },
    { id: 'MSE',  name: 'ミレニアムシークレットレア',   abbr: 'MSE',  weight: 140,  nameStyle: 'silver',   art: 'secret',    fx: 'millennium', frame: 'millennium', desc: 'ミレニアムの金枠に、銀のカード名と斜めキラ。' },
    { id: 'GHR',  name: 'ゴーストレア',                 abbr: 'GHR',  weight: 130,  nameStyle: 'ghost',    art: 'ghost',     fx: 'sparkle',    frame: 'base',       desc: '白く透けるような、幽霊のようなホロ。' },
    { id: 'HR',   name: 'ホログラフィックレア',         abbr: 'HR',   weight: 125,  nameStyle: 'rainbow',  art: 'holo3d',    fx: 'sparkle',    frame: 'base',       desc: '虹色のカード名と、立体的な同心円のホロ。' },
    { id: 'PSE',  name: 'プリズマティックシークレットレア', abbr: 'PSE', weight: 120, nameStyle: 'rainbow', art: 'prism',    fx: 'prism',      frame: 'base',       desc: '細かい格子のプリズマ加工が全体にかかる。' },
    { id: '20SE', name: '20thシークレットレア',         abbr: '20SE', weight: 115,  nameStyle: 'red20',    art: 'secret20',  fx: 'sparkle',    frame: 'base',       desc: '赤と銀のカード名に、赤みのある斜めキラ。' },
    { id: 'ESE',  name: 'エクストラシークレットレア',   abbr: 'ESE',  weight: 110,  nameStyle: 'rainbow',  art: 'prismdiag', fx: 'prism',      frame: 'base',       desc: '菱形のプリズマと斜めの線が重なる。' },
    { id: 'QCSE', name: 'クォーターセンチュリーシークレットレア', abbr: 'QCSE', weight: 105, nameStyle: 'qcs', art: 'secret', fx: 'qcs',        frame: 'base',       desc: '金と銀のカード名に、粒の入った全体加工。' },
    { id: 'SLR',  name: 'スターライトレア',             abbr: 'SLR',  weight: 102,  nameStyle: 'rainbow',  art: 'secret',    fx: 'starlight',  frame: 'base',       desc: 'カード全面が星のようにきらめく。' },
    { id: 'OFR',  name: 'オーバーフレームレア',         abbr: 'OFR',  weight: 100,  nameStyle: 'rainbow',  art: 'prism',     fx: 'starlight',  frame: 'overframe',  desc: 'イラストが枠からはみ出して見える特別仕様。' },
  ];
  const RARITY_TOTAL = RARITIES.reduce((s, r) => s + r.weight, 0); // = 10000

  O.data = {
    ATTRIBUTES, RACES, DIVINE_RACE, KEYWORDS, ATTR_PREFIX, KINDS, ALL_KINDS_ORDER, SPELL_TYPES, TRAP_TYPES, ICONS,
    SPELL_TEXT, TRAP_TEXT, SPELL_NAMES, TRAP_NAMES, SPELL_WORDS, PEND_TEXT, LINK_DIRS, SUBTYPES,
    TRIGGERS, COSTS, ACTIONS, NETA_ACTIONS, CONTINUOUS, QUICK,
    FLAVOR, FLAVOR_WHEN, FLAVOR_THING, FLAVOR_RUMOR, ADJ,
    RARITIES, RARITY_TOTAL,
  };
})();

/* layout.js */
/* 画面表示と PNG 書き出しで共通の配置（単位: カード幅 590 / 高さ 860） */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  const L = {
    W: 590, H: 860, border: 20, radius: 18,
    nameBar: { x: 40, y: 38, w: 510, h: 64 },
    nameText: { x: 54, w: 424, size: 40 },
    attr: { cx: 516, cy: 70, r: 26 },
    level: { y: 108, size: 32, gap: 36, right: 548, left: 42 },
    cardLine: { y: 138, right: 548, size: 26, icon: 34 },
    art: { x: 70, y: 150, w: 450, h: 450 },
    artPend: { x: 40, y: 150, w: 510, h: 360 },
    artFull: { x: 20, y: 20, w: 550, h: 622 },
    artFullPend: { x: 20, y: 20, w: 550, h: 492 },
    pend: { y: 516, h: 90, scaleW: 58, textX: 102, textW: 386 },
    pop: { scale: 1.45 },
    setRow: { y: 632 },
    textBox: { x: 38, y: 642, w: 514, h: 176 },
    typeLine: { x: 52, y: 668, size: 21 },
    effect: { x: 52, y: 676, w: 486, h: 108, size: 18, min: 9 },
    effectST: { x: 52, y: 656, w: 486, h: 150, size: 19, min: 9 },
    statsLine: { y: 790, base: 812, size: 23 },
    foot: { base: 835, size: 12 },
  };
  // リンクマーカー（三角形の頂点）。順番は data.LINK_DIRS と同じ: TL,T,TR,R,BR,B,BL,L
  const a = L.art;
  const cx = a.x + a.w / 2, cy = a.y + a.h / 2, r = a.x + a.w, b = a.y + a.h;
  L.markers = [
    [[a.x - 22, a.y - 22], [a.x + 34, a.y - 22], [a.x - 22, a.y + 34]],
    [[cx - 40, a.y - 4], [cx + 40, a.y - 4], [cx, a.y - 26]],
    [[r + 22, a.y - 22], [r - 34, a.y - 22], [r + 22, a.y + 34]],
    [[r + 4, cy - 40], [r + 4, cy + 40], [r + 26, cy]],
    [[r + 22, b + 22], [r - 34, b + 22], [r + 22, b - 34]],
    [[cx - 40, b + 4], [cx + 40, b + 4], [cx, b + 26]],
    [[a.x - 22, b + 22], [a.x + 34, b + 22], [a.x - 22, b - 34]],
    [[a.x - 4, cy - 40], [a.x - 4, cy + 40], [a.x - 26, cy]],
  ];
  // 種類ごとの色（[上, 下]）と文字色
  L.frames = {
    effect: ['#dc8d4c', '#ad4f1b'], normal: ['#e6c97f', '#b8913a'], fusion: ['#a77bc6', '#6a3a88'],
    ritual: ['#7ba6e6', '#3a5f9f'], synchro: ['#fbfbfd', '#c3c5cd'], xyz: ['#3c3c46', '#121216'],
    link: ['#3b7be0', '#123a8a'], spell: ['#2fb59a', '#13735f'], trap: ['#c25a9a', '#7d2763'],
    token: ['#d2d2d6', '#8f8f96'], pendulum: ['#dc8d4c', '#ad4f1b'], 'pendulum-normal': ['#e6c97f', '#b8913a'],
  };
  L.pendLow = ['#2fb59a', '#13735f'];
  L.darkInk = { xyz: true, link: true, spell: true, trap: true };
  L.artBox = (card, of) => (card.pendulum ? (of ? L.artFullPend : L.artPend) : of ? L.artFull : L.art);
  O.layout = L;
})();

/* generator.js */
/* 入力（名前／Xハンドル＋任意のプロフィール文）からカードを決める。レアリティ抽選もここ。 */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  const D = O.data;

  const RESERVED = ['home', 'explore', 'search', 'intent', 'i', 'settings', 'notifications', 'messages', 'share', 'login', 'signup', 'hashtag', 'compose', 'tos', 'privacy'];

  // X の URL は読み込まず、@ハンドルを取り出すだけ。
  function parseInput(raw) {
    const s = String(raw || '').trim();
    if (!s) return { ok: false, error: '名前か X のハンドルを入れてください。' };
    const url = s.match(/^(?:https?:\/\/)?(?:www\.|mobile\.)?(?:twitter\.com|x\.com)\/(?:#!\/)?@?([A-Za-z0-9_]{1,15})(?:[\/?#].*)?$/i);
    if (url) {
      const h = url[1].toLowerCase();
      if (RESERVED.includes(h)) return { ok: false, error: 'プロフィールの URL（x.com/ハンドル）を入れてください。' };
      return { ok: true, kind: 'x', handle: h, display: h, key: 'x:' + h };
    }
    if (/^(?:https?:\/\/)?(?:www\.)?(?:twitter\.com|x\.com)\/?$/i.test(s)) return { ok: false, error: 'URL にハンドルが見つかりません。' };
    const at = s.match(/^[@＠]([A-Za-z0-9_]{1,15})$/);
    if (at) { const h = at[1].toLowerCase(); return { ok: true, kind: 'x', handle: h, display: h, key: 'x:' + h }; }
    const name = s.normalize('NFKC').replace(/\s+/g, ' ').slice(0, 24);
    return { ok: true, kind: 'name', display: name, key: 'name:' + name };
  }

  function seedString(parsed, profile) {
    const p = String(profile || '').normalize('NFKC').trim().replace(/\s+/g, ' ');
    return 'orica-v2|' + parsed.key + '|' + p;
  }

  function findKeywords(text) {
    const t = String(text || '').normalize('NFKC').toLowerCase();
    return D.KEYWORDS.filter((k) => k.words.some((w) => {
      const lw = w.toLowerCase();
      if (/^[a-z]{1,3}$/.test(lw)) return new RegExp('(^|[^a-z])' + lw + '([^a-z]|$)').test(t);
      return t.includes(lw);
    }));
  }

  const toZen = (n) => String(n).replace(/[0-9]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xfee0));
  const circled = ['①', '②', '③', '④'];
  const kindById = (id) => D.KINDS.find((k) => k.id === id);

  function pickKind(seed) {
    const r = O.rng.create(seed + '|kind');
    return r.weighted(D.KINDS.map((k) => [k.id, k.weight]));
  }

  // opts.kind: 'auto' または KINDS の id / opts.salt: 同じ名前から別のカードを作るときの追加の種
  function generate(rawInput, profile, opts) {
    opts = opts || {};
    const parsed = typeof rawInput === 'object' && rawInput ? rawInput : parseInput(rawInput);
    if (!parsed.ok) throw new Error(parsed.error);
    const base = seedString(parsed, profile) + (opts.salt ? '|' + opts.salt : '');
    const kindId = opts.kind && opts.kind !== 'auto' && kindById(opts.kind) ? opts.kind : pickKind(base);
    const kind = kindById(kindId);
    const seed = base + '|' + kindId;
    const rng = O.rng.create(seed);
    const N = parsed.display;
    const kws = findKeywords((profile || '') + ' ' + N);

    // 属性・種族（魔法・罠でも効果文に使う）
    const aw = { dark: 10, light: 10, earth: 10, water: 10, fire: 10, wind: 10, divine: kindId === 'effect' ? 0.7 : 0 };
    kws.forEach((k) => Object.entries(k.attr || {}).forEach(([a, w]) => { if (a !== 'divine' || kindId === 'effect') aw[a] += w; }));
    const attrId = rng.weighted(Object.entries(aw));
    const attr = D.ATTRIBUTES[attrId];
    let race;
    if (attrId === 'divine' && rng.chance(0.75)) race = D.DIVINE_RACE;
    else race = rng.weighted(D.RACES.map((r) => {
      let w = 2 + (r.attrs.includes(attrId) ? 6 : 0);
      kws.forEach((k) => (w += (k.race && k.race[r.name]) || 0));
      return [r, w];
    }));
    const ctx = { N, race, attr };
    const fill = (tpl) => tpl.replace(/\{N\}/g, N).replace(/\{RACE\}/g, race.name).replace(/\{ATTR\}/g, attr.kanji);
    const netaPool = D.NETA_ACTIONS.slice();
    kws.forEach((k) => k.neta.forEach((n) => netaPool.push(n, n)));

    const hash = O.rng.cyrb128(seed);
    const card = {
      version: 2, input: parsed, profile: String(profile || ''), seed, displayName: N,
      kind: kindId, kindLabel: kind.label, frame: kindId, isMonster: kind.monster,
      keywords: kws.map((k) => k.words[0]),
      setCode: 'ORCA-JP' + String(hash[1] % 1000).padStart(3, '0'),
      serial: String(hash[2] % 100000000).padStart(8, '0'),
      materials: '', text: '', pendulum: null, link: 0, markers: null, level: 0, isRank: false, subtypes: [],
    };

    // ---------- 魔法・罠 ----------
    if (!kind.monster) {
      const isSpell = kindId === 'spell';
      const st = rng.weighted((isSpell ? D.SPELL_TYPES : D.TRAP_TYPES).map((t) => [t, t.weight]));
      card.stType = st.id; card.stLabel = st.label; card.icon = st.icon;
      card.attribute = isSpell ? 'spell' : 'trap';
      card.attributeKanji = isSpell ? '魔' : '罠';
      card.cardLine = isSpell ? '【魔法カード】' : '【罠カード】';
      const nameTpl = rng.pick(isSpell ? D.SPELL_NAMES : D.TRAP_NAMES);
      card.name = nameTpl.replace('{N}', N).replace('{W}', rng.pick(D.SPELL_WORDS));
      let t = fill(rng.pick((isSpell ? D.SPELL_TEXT : D.TRAP_TEXT)[st.id]));
      if (rng.chance(0.5)) t = 'このカード名のカードは１ターンに１枚しか発動できない。\n' + t;
      if (kws.length && rng.chance(0.7)) t += '\n' + (t.includes('②') ? '③' : '②') + '：' + fill(rng.pick(kws[0].neta)) + '。';
      card.text = t;
      card.typeLine = '';
      return card;
    }

    // ---------- モンスター ----------
    card.attribute = attrId; card.attributeKanji = attr.kanji; card.race = race.name;
    let level = attrId === 'divine' ? 10 : rng.int(kind.levels[0], kind.levels[1]);
    if (kindId === 'link') {
      const n = rng.weighted([[1, 2], [2, 4], [3, 4], [4, 3], [5, 1]]);
      card.link = n;
      const dirs = rng.shuffle(D.LINK_DIRS).slice(0, n);
      card.markers = D.LINK_DIRS.map((d) => dirs.includes(d));
      level = 0;
    } else {
      card.level = level;
      card.isRank = kindId === 'xyz';
    }
    // 副タイプ
    if ((kindId === 'effect' || kindId === 'synchro') && level <= 4 && rng.chance(0.3)) card.subtypes.push('チューナー');
    else if (kindId === 'effect' && rng.chance(0.25)) card.subtypes.push(rng.pick(['リバース', 'スピリット', 'ユニオン', 'デュアル', 'トゥーン']));
    if (kindId === 'pendulum' && rng.chance(0.2)) card.subtypes.push('チューナー');

    // 攻守
    const step = rng.chance(0.8) ? 100 : 50;
    const roundTo = (v) => Math.max(0, Math.min(5000, Math.round(v / step) * step));
    const lv = kindId === 'link' ? card.link * 2 + 1 : level;
    if (attrId === 'divine') { card.atk = 4000; card.def = 4000; }
    else if (kindId === 'token') { card.atk = roundTo(level * 150 + rng.int(-200, 300)); card.def = roundTo(level * 150 + rng.int(-200, 300)); }
    else {
      const mul = kindId === 'normal' ? 0.92 : 1;
      card.atk = roundTo((lv * 270 + rng.int(-500, 600)) * mul);
      card.def = roundTo((lv * 240 + rng.int(-700, 500)) * mul);
      if (rng.chance(0.04)) card.atk = 0;
    }
    if (kindId === 'link') card.def = null;

    // カード名
    const P = rng.pick(D.ATTR_PREFIX[attrId]);
    const S = rng.pick(race.suffix);
    const nameTemplates = {
      effect: ['{P}{N}・{S}', '{N}・{S}', '{S}{N}', '超{S}{N}', '{P}{S}－{N}'],
      normal: ['{N}・{S}', '{P}{N}', '{S}{N}'],
      fusion: ['{P}融合{S}{N}', '{N}・ザ・フュージョン{S}', '{N}＆{S}の合体'],
      synchro: ['{P}{N}・アクセル{S}', '{N}・シンクロ{S}', '{P}{S}{N}'],
      xyz: ['Ｎｏ.' + toZen(rng.int(1, 108)) + ' {P}{S}{N}', '{N}・エクシーズ{S}', '{P}{N}・{S}'],
      ritual: ['{N}の化身－{S}', '{P}儀式{S}{N}', '降臨せし{N}'],
      link: ['{N}・リンク{S}', '{P}{N}＠コード', 'リンクリボー{N}', '{S}・{N}－Ｌ'],
      pendulum: ['{P}振り子の{N}', '{N}・ペンデュラム{S}', '{S}{N}－Ｐ'],
      token: ['{N}トークン', 'ミニ{N}トークン'],
    };
    const tpl = attrId === 'divine' ? rng.pick(['{P}神{N}', '{N}・ザ・{S}', '絶対神{N}']) : rng.pick(nameTemplates[kindId]);
    card.name = tpl.replace('{P}', P).replace('{S}', S).replace('{N}', N);
    if (kindId === 'ritual') card.ritualSpell = N + 'の儀式';

    // 素材
    if (kindId === 'fusion') card.materials = rng.pick(['「' + N + '」＋' + race.name + 'モンスター', '「' + N + '」＋' + attr.label + 'モンスター×２', race.name + 'モンスター×２']);
    if (kindId === 'synchro') card.materials = rng.pick(['チューナー＋チューナー以外のモンスター１体以上', 'チューナー＋チューナー以外の' + race.name + 'モンスター１体以上']);
    if (kindId === 'xyz') card.materials = 'レベル' + toZen(level) + 'モンスター×' + toZen(rng.weighted([[2, 6], [3, 2]]));
    if (kindId === 'ritual') card.materials = '「' + card.ritualSpell + '」により降臨。';
    if (kindId === 'link') card.materials = card.link === 1 ? 'レベル４以下の「' + N + '」モンスター１体' : rng.pick(['効果モンスター' + toZen(card.link) + '体', '「' + N + '」を含むモンスター' + toZen(Math.max(2, card.link - 1)) + '体以上', race.name + 'モンスター２体以上']);

    // 効果テキスト
    if (kindId === 'normal' || (kindId === 'pendulum' && rng.chance(0.25))) {
      card.flavor = true;
      if (kindId === 'pendulum') card.pendBase = 'normal';
      card.text = rng.pick(D.FLAVOR)
        .replace(/\{N\}/g, N).replace('{WHEN}', rng.pick(D.FLAVOR_WHEN)).replace('{ADJ}', D.ADJ[attrId])
        .replace('{THING}', rng.pick(D.FLAVOR_THING)).replace('{RUMOR}', rng.pick(D.FLAVOR_RUMOR));
      if (kws.length && kindId === 'normal') card.text += '（' + fill(rng.pick(kws[0].neta)) + '）';
    } else if (kindId === 'token') {
      card.text = 'このカードは「' + N + '」の効果で特殊召喚される。' + fill(rng.pick(['{N}の分身。とにかく元気。', '{N}が呼ぶと必ず３体で現れる。', 'いつの間にか{N}の机の上にいる。']));
    } else {
      const count = kindId === 'effect' ? rng.weighted([[1, 3], [2, 5], [3, 2]]) : rng.weighted([[1, 5], [2, 4]]);
      const effects = [];
      const used = new Set();
      const takeAct = (pool) => {
        for (let i = 0; i < 8; i++) { const a = rng.pick(pool); if (!used.has(a)) { used.add(a); return fill(a); } }
        return fill(rng.pick(pool));
      };
      const perTurn = count >= 2 ? rng.chance(0.6) : rng.chance(0.4);
      for (let i = 0; i < count; i++) {
        const isLast = i === count - 1;
        const actPool = isLast ? netaPool : (rng.chance(0.35) ? netaPool : D.ACTIONS);
        let k = rng.weighted([['trigger', 5], ['ignition', 4], ['continuous', 2], ['quick', 1]]);
        if (kindId === 'xyz' && i === 0) k = 'xyz';
        if (kindId === 'link' && i === 0) k = 'link';
        if (card.subtypes[0] === 'リバース' && i === 0) k = 'flip';
        let e = '';
        if (k === 'trigger') {
          const trig = fill(rng.pick(D.TRIGGERS));
          e = rng.chance(0.4) ? trig + '、' + fill(rng.pick(D.COSTS)) + '発動できる。' : trig + 'に発動できる。';
          e += takeAct(actPool) + '。';
        } else if (k === 'ignition') {
          e = (perTurn ? '' : '１ターンに１度、') + (rng.chance(0.5) ? '自分メインフェイズに発動できる。' : fill(rng.pick(D.COSTS)) + '発動できる。') + takeAct(actPool) + '。';
        } else if (k === 'xyz') {
          e = '１ターンに１度、このカードのX素材を１つ取り除いて発動できる。' + takeAct(actPool) + '。';
        } else if (k === 'link') {
          e = 'このカードのリンク先にモンスターが召喚・特殊召喚された場合に発動できる。' + takeAct(actPool) + '。';
        } else if (k === 'flip') {
          e = 'リバース：' + takeAct(D.ACTIONS) + '。';
        } else if (k === 'continuous') {
          e = 'このカードがモンスターゾーンに存在する限り、' + takeAct(isLast ? netaPool.concat(D.CONTINUOUS) : D.CONTINUOUS) + '。';
        } else {
          e = fill(rng.pick(D.QUICK)) + '。';
        }
        effects.push(e.replace(/。。/g, '。'));
      }
      let head = '';
      if (perTurn) head = count >= 2 ? 'このカード名の' + circled.slice(0, count).join('') + 'の効果はそれぞれ１ターンに１度しか使用できない。' : 'このカード名の効果は１ターンに１度しか使用できない。';
      const body = count === 1 && !perTurn ? effects[0] : effects.map((e, i) => circled[i] + '：' + e).join('\n');
      card.text = (head ? head + '\n' : '') + body;
      if (kindId === 'pendulum') card.pendBase = 'effect';
    }
    if (kindId === 'pendulum') {
      const sc = rng.int(1, 9);
      card.pendulum = { scale: sc, text: fill(rng.pick(D.PEND_TEXT)) };
      card.frame = card.pendBase === 'normal' ? 'pendulum-normal' : 'pendulum';
    }

    // 型ライン
    const parts = [race.name];
    const kindPart = { fusion: '融合', synchro: 'シンクロ', xyz: 'エクシーズ', ritual: '儀式', link: 'リンク', pendulum: 'ペンデュラム' }[kindId];
    if (kindPart) parts.push(kindPart);
    card.subtypes.forEach((s) => parts.push(s));
    if (kindId === 'normal' || card.pendBase === 'normal') parts.push('通常');
    else if (kindId === 'token') parts.push('トークン');
    else parts.push('効果');
    card.typeLine = '【' + parts.join('／') + '】';
    return card;
  }

  // 同じ名前から全種類
  function generateAll(rawInput, profile) {
    return D.ALL_KINDS_ORDER.map((k) => generate(rawInput, profile, { kind: k }));
  }

  // ===== レアリティ =====
  function drawRarity(rand) {
    const r = typeof rand === 'number' ? rand : O.rng.secureFloat();
    let x = r * D.RARITY_TOTAL;
    for (const ra of D.RARITIES) { x -= ra.weight; if (x < 0) return ra; }
    return D.RARITIES[0];
  }
  function rarityFromSeed(str) { return drawRarity(O.rng.create('rarity|' + str).next()); }
  const ALIAS = { OF: 'OFR', SL: 'SLR', PL: 'PLR', GH: 'GHR', ML: 'MLR' };
  function findRarity(key) {
    if (!key) return null;
    let k = String(key).trim().toUpperCase();
    k = ALIAS[k] || k;
    return D.RARITIES.find((r) => r.id.toUpperCase() === k || r.abbr.toUpperCase() === k || r.name === key) || null;
  }
  const rarityPercent = (r) => (r.weight / D.RARITY_TOTAL) * 100;
  const rarityRank = (r) => D.RARITIES.indexOf(r);
  // 演出の強さ: 0 なし / 1 小 / 2 大 / 3 最高レア
  function celebrationTier(r) {
    if (r.id === 'OFR' || r.id === 'SLR') return 3;
    const p = rarityPercent(r);
    if (p <= 1.5) return 2;
    if (p <= 5) return 1;
    return 0;
  }
  function fmtPct(p) {
    return (Math.round(p * 100) / 100).toFixed(2).replace(/0+$/, '').replace(/\.$/, '') + '%';
  }

  O.gen = { parseInput, generate, generateAll, pickKind, drawRarity, rarityFromSeed, findRarity, rarityPercent, rarityRank, celebrationTier, findKeywords, fmtPct, kindById };
})();

/* art.js */
/* 種から作る抽象的な生成アート（属性の色の幾何学模様）。背景と「主役」を別レイヤーで描ける。 */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});

  function hexToRgba(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function polygon(ctx, cx, cy, r, sides, rot) {
    ctx.beginPath();
    for (let i = 0; i < sides; i++) {
      const a = rot + (i / sides) * Math.PI * 2;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
  }
  function star(ctx, cx, cy, r1, r2, points, rot) {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 ? r2 : r1;
      const a = rot + (i / (points * 2)) * Math.PI * 2;
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath();
  }

  // 背景レイヤー
  function drawBackground(ctx, w, h, seed, attrId) {
    const pal = O.data.ATTRIBUTES[attrId].palette;
    const rng = O.rng.create(seed + '|art-bg');
    const cx = w / 2, cy = h / 2, R = Math.hypot(w, h) / 2;
    const s = Math.min(w, h);
    let g = ctx.createRadialGradient(cx, cy * rng.float(0.8, 1.1), s * 0.05, cx, cy, R);
    g.addColorStop(0, pal[2]);
    g.addColorStop(0.45, pal[1]);
    g.addColorStop(1, pal[0]);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // 放射状の光
    const rays = rng.int(10, 26);
    const rot0 = rng.float(0, Math.PI * 2);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < rays; i++) {
      const a = rot0 + (i / rays) * Math.PI * 2;
      const wdt = (Math.PI / rays) * rng.float(0.3, 0.9);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R, a - wdt, a + wdt);
      ctx.closePath();
      ctx.fillStyle = hexToRgba(pal[i % 2 ? 3 : 4], rng.float(0.03, 0.09));
      ctx.fill();
    }
    ctx.restore();

    // 背景の小さな図形
    const n = rng.int(40, 80);
    for (let i = 0; i < n; i++) {
      const x = rng.float(0, w), y = rng.float(0, h);
      const r = rng.float(s * 0.01, s * 0.06);
      ctx.fillStyle = hexToRgba(rng.pick(pal.slice(2)), rng.float(0.06, 0.25));
      ctx.strokeStyle = hexToRgba(rng.pick(pal.slice(2)), rng.float(0.15, 0.45));
      ctx.lineWidth = Math.max(1, s * 0.003);
      const kind = rng.int(0, 2);
      if (kind === 0) polygon(ctx, x, y, r, 3, rng.float(0, 6.28));
      else if (kind === 1) polygon(ctx, x, y, r, 4, Math.PI / 4);
      else { ctx.beginPath(); ctx.arc(x, y, r * 0.6, 0, Math.PI * 2); }
      rng.chance(0.5) ? ctx.fill() : ctx.stroke();
    }

    // 同心の多角形リング
    const rings = rng.int(4, 8);
    const sides = rng.int(3, 8);
    const rrot = rng.float(0, 6.28);
    ctx.save();
    for (let i = rings; i > 0; i--) {
      polygon(ctx, cx, cy, (s * 0.62 * i) / rings, sides, rrot + i * rng.float(0, 0.25));
      ctx.strokeStyle = hexToRgba(pal[i % 2 ? 3 : 4], 0.12 + 0.05 * (rings - i) / rings);
      ctx.lineWidth = s * rng.float(0.002, 0.008);
      ctx.stroke();
    }
    ctx.restore();

    // 粒子
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = hexToRgba(pal[4], rng.float(0.1, 0.6));
      const r = rng.float(0.4, 1.8) * s / 300;
      ctx.beginPath();
      ctx.arc(rng.float(0, w), rng.float(0, h), r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 主役レイヤー（紋章のような図形）。透明背景。
  function drawSubject(ctx, w, h, seed, attrId) {
    const pal = O.data.ATTRIBUTES[attrId].palette;
    const rng = O.rng.create(seed + '|art-subject');
    const cx = w / 2, cy = h / 2, s = Math.min(w, h);
    const rot = rng.float(0, Math.PI * 2);

    // 翼のような弧
    ctx.save();
    const wings = rng.int(2, 5);
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < wings; i++) {
        ctx.beginPath();
        const r = s * (0.22 + i * 0.05);
        const a0 = side < 0 ? Math.PI * 0.75 : -Math.PI * 0.25;
        ctx.ellipse(cx + side * s * 0.08, cy - s * 0.02, r * 1.25, r * 0.5, side * (0.35 + i * 0.12), a0, a0 + Math.PI * 0.5);
        ctx.strokeStyle = hexToRgba(pal[3 + (i % 2)], 0.75 - i * 0.1);
        ctx.lineWidth = s * (0.018 - i * 0.002);
        ctx.lineCap = 'round';
        ctx.shadowColor = pal[3];
        ctx.shadowBlur = s * 0.03;
        ctx.stroke();
      }
    }
    ctx.restore();

    // 外側のトゲ星
    const points = rng.int(5, 12);
    ctx.save();
    ctx.shadowColor = pal[3];
    ctx.shadowBlur = s * 0.06;
    star(ctx, cx, cy, s * 0.36, s * 0.2, points, rot);
    let g = ctx.createLinearGradient(cx - s * 0.36, cy - s * 0.36, cx + s * 0.36, cy + s * 0.36);
    g.addColorStop(0, pal[3]);
    g.addColorStop(0.5, pal[2]);
    g.addColorStop(1, pal[1]);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.lineWidth = s * 0.006;
    ctx.strokeStyle = hexToRgba(pal[4], 0.9);
    ctx.stroke();
    ctx.restore();

    // 内側に重なる多角形
    const layers = rng.int(2, 4);
    for (let i = 0; i < layers; i++) {
      const sides = rng.int(3, 8);
      const r = s * (0.2 - i * 0.045);
      polygon(ctx, cx, cy, r, sides, rot + rng.float(0, 3));
      const gg = ctx.createRadialGradient(cx, cy - r * 0.4, r * 0.1, cx, cy, r);
      gg.addColorStop(0, pal[4]);
      gg.addColorStop(1, i % 2 ? pal[1] : pal[2]);
      ctx.fillStyle = gg;
      ctx.globalAlpha = 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.lineWidth = s * 0.005;
      ctx.strokeStyle = hexToRgba(pal[3], 0.9);
      ctx.stroke();
    }

    // 周回するリングと衛星
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rng.float(-0.6, 0.6));
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.42, s * 0.12, 0, 0, Math.PI * 2);
    ctx.strokeStyle = hexToRgba(pal[4], 0.55);
    ctx.lineWidth = s * 0.006;
    ctx.stroke();
    const sats = rng.int(2, 5);
    for (let i = 0; i < sats; i++) {
      const a = rng.float(0, 6.28);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * s * 0.42, Math.sin(a) * s * 0.12, s * rng.float(0.012, 0.025), 0, Math.PI * 2);
      ctx.fillStyle = pal[4];
      ctx.shadowColor = pal[3];
      ctx.shadowBlur = s * 0.03;
      ctx.fill();
    }
    ctx.restore();

    // 中心の光る核
    const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, s * 0.1);
    core.addColorStop(0, '#ffffff');
    core.addColorStop(0.4, pal[4]);
    core.addColorStop(1, hexToRgba(pal[3], 0));
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(cx, cy, s * 0.1, 0, Math.PI * 2);
    ctx.fill();
  }

  // layer: 'all' | 'bg' | 'subject'
  function render(canvas, w, h, seed, attrId, layer) {
    canvas.width = Math.round(w);
    canvas.height = Math.round(h);
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    if (layer !== 'subject') drawBackground(ctx, w, h, seed, attrId);
    if (layer !== 'bg') drawSubject(ctx, w, h, seed, attrId);
    return canvas;
  }

  O.art = { render, drawBackground, drawSubject, hexToRgba, polygon, star };
})();

/* view.js */
/* カードの DOM 表示と、マウス／傾きに合わせた光の動き */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  const L = O.layout;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  // テキスト欄の上にはキラを置かない（読みやすさのため）
  function sparkleY(y) { return y > 74.5 && y < 95.5 ? y - 72 : y; }
  const SPARKLE_COUNTS = { sparkle: 16, starlight: 46, millennium: 14, qcs: 22, prism: 10, parallel: 12 };

  function sparkleSpans(card, rarity) {
    const n = SPARKLE_COUNTS[rarity.fx] || 0;
    if (!n) return '';
    const rng = O.rng.create(card.seed + '|sparkle|' + rarity.id);
    let html = '';
    for (let i = 0; i < n; i++) {
      const x = rng.float(2, 98).toFixed(1), y = sparkleY(rng.float(2, 98)).toFixed(1);
      const s = rng.float(0.6, 1.6).toFixed(2), d = rng.float(0, 3).toFixed(2), t = rng.float(1.6, 3.4).toFixed(2);
      html += '<i style="left:' + x + '%;top:' + y + '%;--s:' + s + ';animation-delay:-' + d + 's;animation-duration:' + t + 's"></i>';
    }
    return html;
  }

  function iconSvg(name, cls) {
    const ic = O.data.ICONS[name];
    if (!ic) return '';
    return '<svg class="' + (cls || 'st-icon') + '" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ic.d + '" ' +
      (ic.fill ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"') + '/></svg>';
  }

  // カード全体に重ねる SVG（リンクマーカー・Pスケール）
  function overlaySvg(card) {
    let s = '';
    if (card.markers) {
      L.markers.forEach((pts, i) => {
        s += '<polygon class="mk' + (card.markers[i] ? ' on' : '') + '" points="' + pts.map((p) => p.join(',')).join(' ') + '"/>';
      });
    }
    if (card.pendulum) {
      const p = L.pend, sw = p.scaleW;
      [[40, 'l'], [L.W - 40 - sw, 'r']].forEach(([x, side]) => {
        const mx = x + sw / 2, top = p.y + 12;
        s += '<rect class="sc-box" x="' + x + '" y="' + p.y + '" width="' + sw + '" height="' + p.h + '" rx="3"/>';
        s += '<polygon class="sc sc-' + side + '" points="' + mx + ',' + top + ' ' + (mx + 11) + ',' + (top + 16) + ' ' + mx + ',' + (top + 32) + ' ' + (mx - 11) + ',' + (top + 16) + '"/>' +
          '<text class="sc-num" x="' + mx + '" y="' + (p.y + p.h - 14) + '" text-anchor="middle">' + card.pendulum.scale + '</text>';
      });
    }
    return s ? '<svg class="card-svg" viewBox="0 0 ' + L.W + ' ' + L.H + '" aria-hidden="true">' + s + '</svg>' : '';
  }

  function topRow(card) {
    if (!card.isMonster) {
      return '<div class="card-line">' + esc(card.cardLine) + (card.icon ? iconSvg(card.icon) : '') + '</div>';
    }
    if (card.kind === 'link') return '';
    let h = '';
    for (let i = 0; i < card.level; i++) h += '<span class="lv-star"></span>';
    return '<div class="level-row' + (card.isRank ? ' rank' : '') + '">' + h + '</div>';
  }

  // カードを el に描く。opts.image: アップロード画像（HTMLImageElement）, opts.artScale: 生成アートの解像度倍率
  function render(el, card, rarity, opts) {
    opts = opts || {};
    const of = rarity.frame === 'overframe';
    const k = card.kind;
    el.className = [
      'card', 'k-' + k, 'f-' + card.frame, card.isMonster ? 'is-monster' : 'is-st', card.pendulum ? 'is-pend' : '',
      L.darkInk[card.frame] ? 'ink-light' : '', 'cattr-' + card.attribute, 'n-' + rarity.nameStyle, 'a-' + rarity.art,
      'fx-' + rarity.fx, 'fr-' + rarity.frame, of ? 'overframe' : '', opts.image ? 'has-image' : 'gen-art',
      'r-' + rarity.id, opts.still ? 'still' : 'idle',
    ].filter(Boolean).join(' ');
    el.dataset.rarity = rarity.id;
    el.dataset.kind = k;
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', card.name + '（' + card.kindLabel + '・' + rarity.name + '）');

    const effectHtml = (card.materials ? '<span class="mat">' + esc(card.materials) + '</span>\n' : '') + esc(card.text);
    let stats = '';
    if (card.isMonster) {
      stats = '<div class="stats-line"><span>ATK/' + card.atk + '</span>' + (card.kind === 'link' ? '<span class="link-n">LINK-' + card.link + '</span>' : '<span>DEF/' + card.def + '</span>') + '</div>';
    }
    el.innerHTML =
      '<div class="frame"></div>' +
      '<div class="art-wrap"><div class="art-inner"></div><div class="art-fx"></div></div>' +
      (of ? '<div class="window-outline"></div>' : '') +
      (of && !opts.image ? '<canvas class="art-pop"></canvas>' : '') +
      overlaySvg(card) +
      '<div class="name-bar"><span class="name"><span class="name-text">' + esc(card.name) + '</span></span>' +
      '<span class="attr attr-' + card.attribute + '"><b>' + card.attributeKanji + '</b></span></div>' +
      topRow(card) +
      (card.pendulum ? '<div class="pend-text"><span>' + esc(card.pendulum.text) + '</span></div>' : '') +
      '<div class="set-row"><span class="r-abbr">' + esc(rarity.abbr) + '</span><span class="set-code">' + card.setCode + '</span></div>' +
      '<div class="text-box">' + (card.isMonster ? '<div class="type-line">' + esc(card.typeLine) + '</div>' : '') +
      '<div class="effect' + (card.flavor ? ' flavor' : '') + '">' + effectHtml + '</div>' + stats + '</div>' +
      '<div class="card-foot"><span>No.' + card.serial + '</span><span>オリカメーカー｜非公式ファンメイド</span></div>' +
      '<div class="card-fx"></div><div class="sparkles">' + sparkleSpans(card, rarity) + '</div><div class="glare"></div>';

    const inner = el.querySelector('.art-inner');
    const box = L.artBox(card, of);
    const sc = opts.artScale || 2;
    if (opts.image) {
      const img = new Image();
      img.alt = '';
      img.src = opts.image.src;
      inner.appendChild(img);
    } else {
      const c = document.createElement('canvas');
      O.art.render(c, box.w * sc, box.h * sc, card.seed, card.isMonster ? card.attribute : (card.kind === 'spell' ? 'wind' : 'dark'), of ? 'bg' : 'all');
      inner.appendChild(c);
      if (of) {
        const pop = el.querySelector('.art-pop');
        const ps = L.art.w * L.pop.scale;
        O.art.render(pop, ps * sc, ps * sc, card.seed, card.isMonster ? card.attribute : (card.kind === 'spell' ? 'wind' : 'dark'), 'subject');
      }
    }
    requestAnimationFrame(() => fitText(el));
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (el.isConnected) fitText(el); });
    return el;
  }

  function fitOne(box, min, start) {
    if (!box) return;
    let size = start;
    box.style.setProperty('--fs', size);
    let guard = 0;
    while (box.scrollHeight > box.clientHeight + 1 && size > min && guard++ < 40) {
      size -= 0.5;
      box.style.setProperty('--fs', size);
    }
  }
  // フォント（unicode-range で分割）が後から届いたら、表示中のカードの文字の大きさを合わせ直す
  if (document.fonts && document.fonts.addEventListener) {
    let t = 0;
    document.fonts.addEventListener('loadingdone', () => { clearTimeout(t); t = setTimeout(() => document.querySelectorAll('.card:not(.is-back)').forEach((c) => { if (c.querySelector('.name-text')) fitText(c); }), 50); });
  }
  function fitText(el) {
    const name = el.querySelector('.name'), nt = el.querySelector('.name-text');
    if (name && nt) {
      nt.style.transform = '';
      const avail = name.clientWidth, w = nt.scrollWidth;
      if (w > avail && avail > 0) nt.style.transform = 'scaleX(' + (avail / w).toFixed(3) + ')';
    }
    const st = el.classList.contains('is-st');
    fitOne(el.querySelector('.effect'), 9, st ? L.effectST.size : L.effect.size);
    fitOne(el.querySelector('.pend-text'), 8, 15);
  }

  // マウス・タッチ・傾きで光を動かす。getCards は対象カードの配列を返す関数
  function attachTilt(stage, getCard, opts) {
    opts = opts || {};
    let raf = 0, last = null, target = null;
    const apply = () => {
      raf = 0;
      const card = target || getCard();
      if (!card || !last) return;
      const { x, y } = last;
      card.classList.remove('idle');
      card.style.setProperty('--px', (x * 100).toFixed(1) + '%');
      card.style.setProperty('--py', (y * 100).toFixed(1) + '%');
      card.style.setProperty('--rx', ((0.5 - y) * (opts.max || 18)).toFixed(2) + 'deg');
      card.style.setProperty('--ry', ((x - 0.5) * (opts.max || 18) * 1.2).toFixed(2) + 'deg');
    };
    const set = (x, y) => {
      last = { x: Math.max(0, Math.min(1, x)), y: Math.max(0, Math.min(1, y)) };
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onPointer = (e) => {
      const card = e.target.closest ? e.target.closest('.card:not(.is-back)') : null;
      const c = card || getCard();
      if (!c) return;
      target = c;
      const r = c.getBoundingClientRect();
      set((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    };
    const reset = (c) => {
      if (!c) return;
      c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg');
      if (!c.classList.contains('still')) { c.style.removeProperty('--px'); c.style.removeProperty('--py'); c.classList.add('idle'); }
    };
    stage.addEventListener('pointermove', (e) => {
      const card = e.target.closest ? e.target.closest('.card:not(.is-back)') : null;
      if (target && card !== target) reset(target);
      onPointer(e);
    });
    stage.addEventListener('pointerdown', onPointer);
    stage.addEventListener('pointerleave', () => { reset(target); target = null; });
    let on = false;
    const onOrient = (e) => {
      if (e.gamma == null || e.beta == null) return;
      target = null;
      set(0.5 + Math.max(-30, Math.min(30, e.gamma)) / 60, 0.5 + Math.max(-30, Math.min(30, e.beta - 45)) / 60);
    };
    function enableOrientation() {
      if (on) return Promise.resolve(true);
      const DOE = window.DeviceOrientationEvent;
      if (!DOE) return Promise.resolve(false);
      const go = () => { window.addEventListener('deviceorientation', onOrient); on = true; return true; };
      if (typeof DOE.requestPermission === 'function') return DOE.requestPermission().then((s) => (s === 'granted' ? go() : false)).catch(() => false);
      return Promise.resolve(go());
    }
    return { enableOrientation, needsPermission: !!(window.DeviceOrientationEvent && typeof window.DeviceOrientationEvent.requestPermission === 'function') };
  }

  O.view = { render, fitText, attachTilt, esc, sparkleY, sparkleSpans, iconSvg, SPARKLE_COUNTS };
})();

/* exporter.js */
/* カードを canvas に描き直して PNG にする（DOM のスクリーンショットではなく自前描画） */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  const SERIF = '"Noto Serif CJK JP", "Noto Serif JP", "Hiragino Mincho ProN", "Yu Mincho", "YuMincho", serif';
  const SANS = '"Noto Sans CJK JP", "Noto Sans JP", "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Yu Gothic", "Meiryo", sans-serif';
  // カード用の同梱フォント（engine/fonts.css）。読み込めないときは明朝にフォールバック
  const NAME_F = 'OricaName, ' + SERIF, TEXT_F = 'OricaText, ' + SERIF, NUM_F = 'OricaNum, ' + SERIF;
  const RAINBOW = ['#ff3d7f', '#ffd43d', '#3dff8b', '#3dc8ff', '#b43dff'];

  const ATTR_GRAD = {
    dark: ['#c98cff', '#5a1f8c', '#26073d'], light: ['#fff6c2', '#e3b21a', '#7a5600'], earth: ['#e6c08a', '#8a5a2b', '#3a2410'],
    water: ['#a8e6ff', '#1f72c4', '#0a2c55'], fire: ['#ffc27a', '#d93a14', '#5c0d00'], wind: ['#b8ffd8', '#2a9e5c', '#0b3d22'],
    divine: ['#ffffff', '#e8b923', '#6a4a00'], spell: ['#b8ffe8', '#1d9a7a', '#08402f'], trap: ['#ffc0e6', '#b0457f', '#4a0f30'],
  };
  const LX = 0.3, LY = 0.28; // 書き出し時の光の位置

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function lin(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((s, i) => (Array.isArray(s) ? g.addColorStop(s[0], s[1]) : g.addColorStop(i / (stops.length - 1), s)));
    return g;
  }
  // 角度 deg の方向に虹色の帯を repeat 回くり返すグラデーション
  function rainbowBands(ctx, b, deg, repeat, shift, colors) {
    colors = colors || RAINBOW;
    const a = (deg * Math.PI) / 180, cx = b.x + b.w / 2, cy = b.y + b.h / 2, len = Math.hypot(b.w, b.h) / 2;
    const dx = Math.cos(a) * len, dy = Math.sin(a) * len;
    const g = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
    const n = repeat * colors.length;
    for (let i = 0; i <= n; i++) {
      g.addColorStop(Math.min(1, i / n), colors[(i + Math.round(shift * colors.length)) % colors.length]);
    }
    return g;
  }
  function clipRect(ctx, b, fn) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(b.x, b.y, b.w, b.h);
    ctx.clip();
    fn();
    ctx.restore();
  }

  function drawArtFx(ctx, b, art, u) {
    ctx.save();
    ctx.beginPath(); ctx.rect(b.x, b.y, b.w, b.h); ctx.clip();
    const dodge = (alpha, fn) => { ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = Math.min(1, alpha * 1.5); fn(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };
    const fine = (deg, gap, width, color) => {
      ctx.strokeStyle = color; ctx.lineWidth = width;
      const a = (deg * Math.PI) / 180, L = b.w + b.h;
      ctx.beginPath();
      for (let t = -L; t < L; t += gap) {
        const cx = b.x + b.w / 2 + Math.cos(a + Math.PI / 2) * t, cy = b.y + b.h / 2 + Math.sin(a + Math.PI / 2) * t;
        ctx.moveTo(cx - Math.cos(a) * L, cy - Math.sin(a) * L);
        ctx.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L);
      }
      ctx.stroke();
    };
    const checker = (size, diag, alpha) => {
      const s = size * u;
      for (let y = b.y - s * 2, j = 0; y < b.y + b.h + s; y += s, j++) {
        for (let x = b.x - s * 2, i = 0; x < b.x + b.w + s; x += s, i++) {
          if ((i + j) % 2) continue;
          const t = ((x - b.x) + (y - b.y)) / (b.w + b.h);
          ctx.fillStyle = 'hsla(' + Math.round(t * 720 + 330) % 360 + ',100%,65%,' + alpha + ')';
          if (diag) { ctx.beginPath(); ctx.moveTo(x + s / 2, y); ctx.lineTo(x + s, y + s / 2); ctx.lineTo(x + s / 2, y + s); ctx.lineTo(x, y + s / 2); ctx.fill(); }
          else ctx.fillRect(x, y, s / 2, s / 2), ctx.fillRect(x + s / 2, y + s / 2, s / 2, s / 2);
        }
      }
    };
    switch (art) {
      case 'holo':
        dodge(0.42, () => { ctx.fillStyle = rainbowBands(ctx, b, 115, 5, 0.3); ctx.fillRect(b.x, b.y, b.w, b.h); });
        break;
      case 'holo3d':
        dodge(0.5, () => { ctx.fillStyle = rainbowBands(ctx, b, 115, 5, 0.3); ctx.fillRect(b.x, b.y, b.w, b.h); });
        ctx.strokeStyle = 'rgba(255,255,255,.28)'; ctx.lineWidth = 2 * u;
        for (let r = 6 * u; r < b.w * 1.3; r += 6 * u) { ctx.beginPath(); ctx.arc(b.x + b.w * LX, b.y + b.h * LY, r, 0, Math.PI * 2); ctx.stroke(); }
        break;
      case 'secret': case 'secret20':
        dodge(0.55, () => { ctx.fillStyle = rainbowBands(ctx, b, -45, 4, 0.3); ctx.fillRect(b.x, b.y, b.w, b.h); });
        dodge(0.6, () => fine(45, 4.5 * u, 1.2 * u, 'rgba(255,255,255,.55)'));
        if (art === 'secret20') { ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = lin(ctx, b.x, b.y, b.x + b.w, b.y + b.h, ['rgba(255,26,58,.3)', 'rgba(255,26,58,0)', 'rgba(255,26,58,.22)']); ctx.fillRect(b.x, b.y, b.w, b.h); }
        break;
      case 'goldsecret':
        dodge(0.55, () => { ctx.fillStyle = rainbowBands(ctx, b, -45, 4, 0.3, ['#7a5200', '#ffe9a0', '#b8860b', '#fff3c4', '#d4a017']); ctx.fillRect(b.x, b.y, b.w, b.h); });
        dodge(0.6, () => fine(45, 4.5 * u, 1.2 * u, 'rgba(255,240,190,.6)'));
        break;
      case 'prism':
        dodge(0.55, () => checker(16, false, 0.8));
        dodge(0.3, () => { ctx.fillStyle = rainbowBands(ctx, b, 115, 2, 0.2); ctx.fillRect(b.x, b.y, b.w, b.h); });
        break;
      case 'prismdiag':
        dodge(0.55, () => checker(20, true, 0.8));
        dodge(0.4, () => fine(45, 5 * u, 1 * u, 'rgba(255,255,255,.5)'));
        dodge(0.3, () => { ctx.fillStyle = rainbowBands(ctx, b, 135, 2, 0.2); ctx.fillRect(b.x, b.y, b.w, b.h); });
        break;
      case 'gold':
        ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.55;
        ctx.fillStyle = lin(ctx, b.x, b.y, b.x + b.w, b.y + b.h, ['#7a5200', '#ffe9a0', '#b8860b', '#fff3c4', '#7a5200']); ctx.fillRect(b.x, b.y, b.w, b.h);
        break;
      case 'collector': {
        const s = 9 * u;
        dodge(0.75, () => {
          for (let y = b.y + s / 2; y < b.y + b.h; y += s) for (let x = b.x + s / 2; x < b.x + b.w; x += s) {
            const ang = Math.atan2(y - (b.y + b.h * LY), x - (b.x + b.w * LX));
            ctx.fillStyle = 'hsl(' + Math.round(((ang / Math.PI) * 180 + 360) % 360) + ',100%,70%)';
            ctx.beginPath(); ctx.arc(x, y, 1.5 * u, 0, Math.PI * 2); ctx.fill();
          }
        });
        break;
      }
      case 'relief': {
        ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.85;
        const g = ctx.createRadialGradient(b.x + b.w * LX, b.y + b.h * LY, 0, b.x + b.w * LX, b.y + b.h * LY, b.w);
        g.addColorStop(0, '#fff6d0'); g.addColorStop(0.35, '#c8962a'); g.addColorStop(0.8, '#3a2600');
        ctx.fillStyle = g; ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
        ctx.lineWidth = 6 * u;
        ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.beginPath(); ctx.moveTo(b.x, b.y + b.h); ctx.lineTo(b.x, b.y); ctx.lineTo(b.x + b.w, b.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.beginPath(); ctx.moveTo(b.x + b.w, b.y); ctx.lineTo(b.x + b.w, b.y + b.h); ctx.lineTo(b.x, b.y + b.h); ctx.stroke();
        break;
      }
      case 'ghost':
        ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = 0.5;
        ctx.fillStyle = rainbowBands(ctx, b, 115, 4, 0.3, ['#ffffff', '#cfe3ff', '#ffffff', '#e8d8ff']); ctx.fillRect(b.x, b.y, b.w, b.h);
        break;
      default:
    }
    ctx.restore();
  }

  function drawCardFx(ctx, W, H, fx, u) {
    const b = { x: 0, y: 0, w: W, h: H };
    ctx.save();
    const dodge = (alpha, fn) => { ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = Math.min(1, alpha * 1.5); fn(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; };
    const lines = (deg, gap, width, color) => {
      ctx.strokeStyle = color; ctx.lineWidth = width;
      const a = (deg * Math.PI) / 180, L = W + H;
      ctx.beginPath();
      for (let t = -L; t < L; t += gap) {
        const cx = W / 2 + Math.cos(a + Math.PI / 2) * t, cy = H / 2 + Math.sin(a + Math.PI / 2) * t;
        ctx.moveTo(cx - Math.cos(a) * L, cy - Math.sin(a) * L); ctx.lineTo(cx + Math.cos(a) * L, cy + Math.sin(a) * L);
      }
      ctx.stroke();
    };
    if (fx === 'prism') {
      const s = 18 * u;
      dodge(0.22, () => {
        for (let y = 0, j = 0; y < H; y += s / 2, j++) for (let x = 0, i = 0; x < W; x += s / 2, i++) {
          if ((i + j) % 2) continue;
          ctx.fillStyle = 'hsl(' + Math.round(((x + y) / (W + H)) * 720 + 330) % 360 + ',100%,70%)';
          ctx.fillRect(x, y, s / 2, s / 2);
        }
      });
    } else if (fx === 'starlight') {
      dodge(0.3, () => { ctx.fillStyle = rainbowBands(ctx, b, 115, 4, 0.3); ctx.fillRect(0, 0, W, H); });
      dodge(0.45, () => { lines(60, 3.5 * u, 1 * u, 'rgba(255,255,255,.5)'); lines(-60, 3.5 * u, 1 * u, 'rgba(255,255,255,.3)'); });
    } else if (fx === 'parallel') {
      dodge(0.22, () => { ctx.fillStyle = rainbowBands(ctx, b, 120, 3, 0.4, ['#ffffff', '#cfe8ff', '#ffe9fb', '#ffffff', '#e9ffe8']); ctx.fillRect(0, 0, W, H); });
      dodge(0.3, () => lines(30, 7 * u, 0.8 * u, 'rgba(255,255,255,.5)'));
    } else if (fx === 'relief') {
      ctx.globalCompositeOperation = 'soft-light';
      ctx.fillStyle = lin(ctx, 0, 0, W, H, [[0, 'rgba(255,255,255,.65)'], [0.3, 'rgba(255,255,255,0)'], [0.7, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.65)']]);
      ctx.fillRect(0, 0, W, H);
    } else if (fx === 'millennium') {
      ctx.globalCompositeOperation = 'soft-light'; ctx.globalAlpha = 0.35;
      const cx = W / 2, cy = H * 0.44, R = Math.hypot(W, H);
      for (let d = 0; d < 360; d += 12) {
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, (d * Math.PI) / 180, ((d + 4) * Math.PI) / 180); ctx.closePath();
        ctx.fillStyle = '#fff3c4'; ctx.fill();
      }
    } else if (fx === 'qcs') {
      dodge(0.35, () => { ctx.fillStyle = lin(ctx, 0, 0, W, H, ['#d8a520', '#f2f5f8', '#9aa3ad', '#ffe58a', '#f2f5f8']); ctx.fillRect(0, 0, W, H); });
      const s = 12 * u;
      dodge(0.5, () => { ctx.fillStyle = '#fff'; for (let y = s / 2; y < H; y += s) for (let x = s / 2; x < W; x += s) { ctx.beginPath(); ctx.arc(x, y, 1.1 * u, 0, Math.PI * 2); ctx.fill(); } });
    }
    ctx.restore();
  }

  function drawSparkles(ctx, card, rarity, W, H, u) {
    const n = O.view.SPARKLE_COUNTS[rarity.fx] || 0;
    if (!n) return;
    const rng = O.rng.create(card.seed + '|sparkle|' + rarity.id);
    const tint = rarity.fx === 'millennium' || rarity.fx === 'qcs' ? '#ffe58a' : '#ffe9ff';
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < n; i++) {
      const x = (rng.float(2, 98) / 100) * W, y = (O.view.sparkleY(rng.float(2, 98)) / 100) * H, s = rng.float(0.6, 1.6);
      rng.float(0, 3); rng.float(1.6, 3.4);
      const r = 8 * s * u * 0.85;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, '#fff'); g.addColorStop(0.3, tint); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(x, y - r); ctx.lineTo(x + r * 0.16, y - r * 0.16); ctx.lineTo(x + r, y); ctx.lineTo(x + r * 0.16, y + r * 0.16);
      ctx.lineTo(x, y + r); ctx.lineTo(x - r * 0.16, y + r * 0.16); ctx.lineTo(x - r, y); ctx.lineTo(x - r * 0.16, y - r * 0.16);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }

  const KINSOKU_HEAD = '。、，．・：；？！ー」』）】〕］｝〉》ぁぃぅぇぉっゃゅょァィゥェォッャュョ…';
  function wrapLines(ctx, text, maxW) {
    const out = [];
    String(text).split('\n').forEach((para) => {
      let line = '';
      for (const ch of Array.from(para)) {
        const t = line + ch;
        if (ctx.measureText(t).width > maxW && line && !KINSOKU_HEAD.includes(ch)) { out.push(line); line = ch; }
        else line = t;
      }
      out.push(line);
    });
    return out;
  }

  function nameFill(ctx, style, x, y, w, h) {
    switch (style) {
      case 'silver': return lin(ctx, 0, y, 0, y + h, [[0, '#ffffff'], [0.35, '#c9d1d9'], [0.52, '#7d8794'], [0.7, '#eef3f7'], [1, '#8e98a3']]);
      case 'gold': return lin(ctx, 0, y, 0, y + h, [[0, '#fff6c8'], [0.35, '#f5cf55'], [0.55, '#a8740e'], [0.75, '#ffe58a'], [1, '#9a6a0a']]);
      case 'platinum': return lin(ctx, 0, y, 0, y + h, [[0, '#ffffff'], [0.35, '#dfe9f5'], [0.55, '#9fb1c6'], [0.75, '#f4f8ff'], [1, '#a9b8cc']]);
      case 'ghost': return lin(ctx, 0, y, 0, y + h, ['#ffffff', '#eef4ff', '#c8d6ea']);
      case 'rainbow': return lin(ctx, x, 0, x + w, 0, ['#ff6b8b', '#ffd36b', '#8bff9b', '#6be4ff', '#b78bff', '#ff6bd6']);
      case 'red20': return lin(ctx, x, 0, x + w, 0, ['#ff4d4d', '#ffd0d0', '#d81b2a', '#ffffff', '#ff3b3b']);
      case 'qcs': return lin(ctx, x, 0, x + w, 0, ['#fff1b8', '#d8a520', '#f2f5f8', '#9aa3ad', '#ffe58a', '#ffffff']);
      default: return null;
    }
  }

  function drawIcon(ctx, name, x, y, size, color) {
    const ic = O.data.ICONS[name];
    if (!ic || typeof Path2D === 'undefined') return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size / 24, size / 24);
    const p = new Path2D(ic.d);
    if (ic.fill) { ctx.fillStyle = color; ctx.fill(p); }
    else { ctx.strokeStyle = color; ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(p); }
    ctx.restore();
  }
  function fitText(ctx, text, box, fam, start, min, opts) {
    opts = opts || {};
    let size = start, lines, lh;
    for (; size >= min; size -= 0.5) {
      ctx.font = (opts.italic ? 'italic ' : '') + '400 ' + size * opts.u + 'px ' + fam;
      lines = wrapLines(ctx, text, box.w);
      lh = size * opts.u * 1.32;
      if (lines.length * lh <= box.h) break;
    }
    return { size, lines, lh };
  }
  const artAttr = (card) => (card.isMonster ? card.attribute : card.kind === 'spell' ? 'wind' : 'dark');

  // card: generator の結果, rarity: レアリティ, image: アップロード画像（任意）, scale: 解像度倍率
  function renderCard(card, rarity, image, scale) {
    scale = scale || 2;
    const L = O.layout, u = scale, W = L.W * u, H = L.H * u;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const of = rarity.frame === 'overframe';
    const [fa, fb] = L.frames[card.frame] || L.frames.effect;
    const S = (v) => v * u;
    const dark = !!L.darkInk[card.frame];
    const nameInk = dark || of ? '#f4f4f4' : '#111';
    const goldish = rarity.frame === 'gold' || rarity.frame === 'millennium';

    rr(ctx, 0, 0, W, H, S(L.radius));
    ctx.save();
    ctx.clip();
    if (goldish) ctx.fillStyle = lin(ctx, 0, 0, W, H, ['#7a5a12', '#f7e08a', '#b8892a', '#fff2b0', '#a07818', '#f0d27a']);
    else if (rarity.frame === 'platinum') ctx.fillStyle = lin(ctx, 0, 0, W, H, ['#7d8794', '#f4f8ff', '#a9b8cc', '#ffffff', '#8e98a3', '#e0e8f2']);
    else ctx.fillStyle = lin(ctx, 0, 0, W * 0.5, H, ['#2b2621', '#1b1714', '#0c0a09']);
    ctx.fillRect(0, 0, W, H);

    // 種類ごとの色の枠
    const fr = { x: S(20), y: S(20), w: S(550), h: S(820) };
    rr(ctx, fr.x, fr.y, fr.w, fr.h, S(6));
    if (card.pendulum) ctx.fillStyle = lin(ctx, 0, fr.y, 0, fr.y + fr.h, [[0, fa], [0.56, fb], [0.64, L.pendLow[0]], [1, L.pendLow[1]]]);
    else ctx.fillStyle = lin(ctx, fr.x, fr.y, fr.x + fr.w * 0.35, fr.y + fr.h, [fa, fb]);
    ctx.fill();
    const hl = ctx.createRadialGradient(fr.x + fr.w * 0.3, fr.y + fr.h * 0.2, 0, fr.x + fr.w * 0.3, fr.y + fr.h * 0.2, fr.w);
    hl.addColorStop(0, 'rgba(255,255,255,.19)'); hl.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = hl; ctx.fill();
    if (rarity.frame === 'millennium') {
      ctx.save(); ctx.clip(); ctx.globalCompositeOperation = 'overlay'; ctx.strokeStyle = 'rgba(255,243,196,.35)'; ctx.lineWidth = S(2);
      for (let t = -H; t < W + H; t += S(10)) { ctx.beginPath(); ctx.moveTo(t, 0); ctx.lineTo(t + H, H); ctx.moveTo(t, H); ctx.lineTo(t + H, 0); ctx.stroke(); }
      ctx.restore();
    }
    ctx.lineWidth = S(2); ctx.strokeStyle = 'rgba(0,0,0,.35)'; rr(ctx, fr.x, fr.y, fr.w, fr.h, S(6)); ctx.stroke();

    // イラスト
    const box = L.artBox(card, of);
    const win = L.artBox(card, false);
    const ab = { x: S(box.x), y: S(box.y), w: S(box.w), h: S(box.h) };
    if (!of) {
      const bw = S(8);
      ctx.fillStyle = goldish ? '#b8892a' : rarity.frame === 'platinum' ? '#a9b8cc' : 'rgba(0,0,0,.3)';
      ctx.fillRect(ab.x - bw, ab.y - bw, ab.w + bw * 2, ab.h + bw * 2);
      ctx.fillStyle = goldish ? '#fff2b0' : rarity.frame === 'platinum' ? '#ffffff' : '#2a2118';
      ctx.fillRect(ab.x - S(3), ab.y - S(3), ab.w + S(6), ab.h + S(6));
    }
    clipRect(ctx, ab, () => {
      const filters = { ghost: 'grayscale(.85) brightness(1.55) contrast(.72)', gold: 'sepia(.35) saturate(1.25) brightness(1.05)', relief: 'sepia(.55) saturate(1.3) contrast(1.15) brightness(1.05)', secret20: 'saturate(1.2) hue-rotate(-8deg)', goldsecret: 'sepia(.3) saturate(1.2)' };
      if (of && 'filter' in ctx) ctx.filter = 'brightness(.72) saturate(1.2)';
      else if (filters[rarity.art] && 'filter' in ctx) ctx.filter = filters[rarity.art];
      if (image) {
        const iw = image.naturalWidth || image.width, ih = image.naturalHeight || image.height;
        const sc = Math.max(ab.w / iw, ab.h / ih);
        ctx.drawImage(image, ab.x + (ab.w - iw * sc) / 2, ab.y + (ab.h - ih * sc) / 2, iw * sc, ih * sc);
      } else {
        const art = O.art.render(document.createElement('canvas'), ab.w, ab.h, card.seed, artAttr(card), of ? 'bg' : 'all');
        ctx.drawImage(art, ab.x, ab.y, ab.w, ab.h);
      }
      ctx.filter = 'none';
      if (rarity.art === 'ghost' && !('filter' in ctx)) { ctx.fillStyle = 'rgba(240,245,255,.55)'; ctx.fillRect(ab.x, ab.y, ab.w, ab.h); }
    });
    drawArtFx(ctx, ab, rarity.art, u);

    if (of) {
      const wb = { x: S(win.x), y: S(win.y), w: S(win.w), h: S(win.h) };
      ctx.save();
      ctx.shadowColor = 'rgba(255,229,138,.8)'; ctx.shadowBlur = S(14);
      ctx.strokeStyle = '#fff2b0'; ctx.lineWidth = S(3);
      ctx.strokeRect(wb.x - S(1.5), wb.y - S(1.5), wb.w + S(3), wb.h + S(3));
      ctx.restore();
      if (!image) {
        const ps = L.art.w * L.pop.scale;
        const pop = O.art.render(document.createElement('canvas'), S(ps), S(ps), card.seed, artAttr(card), 'subject');
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,.65)'; ctx.shadowBlur = S(10); ctx.shadowOffsetY = S(8);
        ctx.drawImage(pop, S(L.W / 2 - ps / 2), S(win.y + win.h / 2 - ps / 2), S(ps), S(ps));
        ctx.restore();
      }
    }

    drawCardFx(ctx, W, H, rarity.fx, u);

    // リンクマーカー
    if (card.markers) {
      L.markers.forEach((pts, i) => {
        ctx.beginPath();
        pts.forEach((p, j) => (j ? ctx.lineTo(S(p[0]), S(p[1])) : ctx.moveTo(S(p[0]), S(p[1]))));
        ctx.closePath();
        ctx.save();
        if (card.markers[i]) { ctx.shadowColor = '#ff6a3a'; ctx.shadowBlur = S(6); ctx.fillStyle = '#ff5a2a'; }
        else ctx.fillStyle = '#2b2d36';
        ctx.fill();
        ctx.restore();
        ctx.lineJoin = 'round'; ctx.lineWidth = S(2.5); ctx.strokeStyle = card.markers[i] ? '#ffe2b8' : '#0b0c10'; ctx.stroke();
      });
    }

    // 名前の帯
    const nb = L.nameBar;
    rr(ctx, S(nb.x), S(nb.y), S(nb.w), S(nb.h), S(4));
    if (of) ctx.fillStyle = 'rgba(0,0,0,.45)';
    else ctx.fillStyle = lin(ctx, 0, S(nb.y), 0, S(nb.y + nb.h), [[0, 'rgba(255,255,255,.22)'], [0.5, 'rgba(255,255,255,.06)'], [1, 'rgba(0,0,0,.08)']]);
    ctx.fill();
    ctx.lineWidth = S(2.5);
    ctx.strokeStyle = goldish ? '#d9b24a' : rarity.frame === 'platinum' ? '#dfe9f5' : of ? 'rgba(255,255,255,.4)' : 'rgba(0,0,0,.4)';
    ctx.stroke();

    // カード名
    ctx.save();
    ctx.font = '400 ' + S(L.nameText.size) + 'px ' + NAME_F;
    ctx.textBaseline = 'middle';
    const tw = ctx.measureText(card.name).width, avail = S(L.nameText.w);
    ctx.translate(S(L.nameText.x), S(nb.y + nb.h / 2 + 1));
    ctx.scale(Math.min(1, avail / tw), 1);
    const fill = nameFill(ctx, rarity.nameStyle, 0, -S(20), tw, S(40));
    if (fill) {
      if (rarity.nameStyle === 'ghost') { ctx.shadowColor = '#b9d4ff'; ctx.shadowBlur = S(8); }
      ctx.fillStyle = 'rgba(0,0,0,.7)';
      if (card.frame === 'synchro' || card.frame === 'token' || (card.flavor && rarity.nameStyle === 'ghost')) { ctx.lineWidth = S(2.5); ctx.strokeStyle = 'rgba(0,0,0,.85)'; ctx.lineJoin = 'round'; ctx.strokeText(card.name, 0, 0); }
      ctx.fillText(card.name, 0, S(1.5));
      ctx.fillStyle = fill;
      ctx.fillText(card.name, 0, 0);
    } else {
      if (dark) { ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = S(2); }
      ctx.fillStyle = nameInk;
      ctx.fillText(card.name, 0, 0);
    }
    ctx.restore();

    // 属性マーク（魔法・罠は「魔」「罠」）
    const at = L.attr, ag = ATTR_GRAD[card.attribute];
    ctx.save();
    ctx.beginPath(); ctx.arc(S(at.cx), S(at.cy), S(at.r + 5), 0, Math.PI * 2); ctx.fillStyle = '#3b2a10'; ctx.fill();
    ctx.beginPath(); ctx.arc(S(at.cx), S(at.cy), S(at.r + 3), 0, Math.PI * 2); ctx.fillStyle = card.attribute === 'divine' ? '#fff3c4' : '#f7e7b5'; ctx.fill();
    const rg = ctx.createRadialGradient(S(at.cx - 8), S(at.cy - 9), 0, S(at.cx), S(at.cy), S(at.r));
    rg.addColorStop(0, ag[0]); rg.addColorStop(0.6, ag[1]); rg.addColorStop(1, ag[2]);
    ctx.beginPath(); ctx.arc(S(at.cx), S(at.cy), S(at.r), 0, Math.PI * 2); ctx.fillStyle = rg; ctx.fill();
    ctx.font = '900 ' + S(30) + 'px ' + SERIF; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillText(card.attributeKanji, S(at.cx), S(at.cy + 1));
    ctx.fillStyle = '#fff'; ctx.fillText(card.attributeKanji, S(at.cx), S(at.cy - 1));
    ctx.restore();

    if (!card.isMonster) {
      // 【魔法カード】＋アイコン
      const cl = L.cardLine;
      ctx.save();
      ctx.font = '400 ' + S(cl.size) + 'px ' + NAME_F;
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      let right = S(cl.right);
      if (card.icon) {
        const isz = S(cl.icon);
        const icx = right - isz / 2, icy = S(cl.y - 12);
        ctx.beginPath(); ctx.arc(icx, icy, isz / 2 + S(2), 0, Math.PI * 2); ctx.fillStyle = '#f7e7b5'; ctx.fill();
        const ig = ctx.createRadialGradient(icx - isz * 0.15, icy - isz * 0.2, 0, icx, icy, isz / 2);
        ig.addColorStop(0, '#ff8a6a'); ig.addColorStop(0.6, '#c2261a'); ig.addColorStop(1, '#5a0a05');
        ctx.beginPath(); ctx.arc(icx, icy, isz / 2, 0, Math.PI * 2); ctx.fillStyle = ig; ctx.fill();
        drawIcon(ctx, card.icon, icx - isz * 0.36, icy - isz * 0.36, isz * 0.72, '#fff');
        right -= isz + S(6);
      }
      ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = S(2);
      ctx.fillStyle = nameInk;
      ctx.fillText(card.cardLine, right, S(cl.y - 12));
      ctx.restore();
    } else if (card.kind !== 'link') {
      const lv = L.level;
      for (let i = 0; i < card.level; i++) {
        const cx = card.isRank ? S(lv.left + lv.size / 2 + i * lv.gap) : S(lv.right - lv.size / 2 - i * lv.gap);
        const cy = S(lv.y + 18), r = S(lv.size / 2);
        ctx.beginPath(); ctx.arc(cx, cy, r + S(1.5), 0, Math.PI * 2); ctx.fillStyle = card.isRank ? '#3b2a10' : '#3a1004'; ctx.fill();
        const sg = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.4, 0, cx, cy, r);
        if (card.isRank) { sg.addColorStop(0, '#fff3b0'); sg.addColorStop(0.55, '#e8b923'); sg.addColorStop(1, '#8a6206'); }
        else { sg.addColorStop(0, '#ffd9a0'); sg.addColorStop(0.55, '#e2551f'); sg.addColorStop(1, '#7a1c05'); }
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fillStyle = sg; ctx.fill();
        O.art.star(ctx, cx, cy + r * 0.04, r * 0.68, r * 0.27, 5, -Math.PI / 2);
        ctx.fillStyle = card.isRank ? '#111' : lin(ctx, 0, cy - r, 0, cy + r, ['#fff8d8', '#ffcf4a']);
        ctx.fill();
      }
    }

    // ペンデュラムの欄
    if (card.pendulum) {
      const p = L.pend;
      [40, L.W - 40 - p.scaleW].forEach((x, side) => {
        rr(ctx, S(x), S(p.y), S(p.scaleW), S(p.h), S(3)); ctx.fillStyle = '#f5eedb'; ctx.fill(); ctx.lineWidth = S(2); ctx.strokeStyle = '#1d6e58'; ctx.stroke();
        const mx = S(x + p.scaleW / 2), top = S(p.y + 12);
        ctx.beginPath(); ctx.moveTo(mx, top); ctx.lineTo(mx + S(11), top + S(16)); ctx.lineTo(mx, top + S(32)); ctx.lineTo(mx - S(11), top + S(16)); ctx.closePath();
        ctx.fillStyle = side ? '#e0402e' : '#2f7fe0'; ctx.fill();
        ctx.font = '700 ' + S(32) + 'px ' + NUM_F; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = '#111';
        ctx.fillText(String(card.pendulum.scale), mx, S(p.y + p.h - 14));
      });
      ctx.textAlign = 'left';
      rr(ctx, S(p.textX), S(p.y), S(p.textW), S(p.h), S(3));
      ctx.fillStyle = lin(ctx, 0, S(p.y), 0, S(p.y + p.h), ['rgba(245,238,219,.95)', 'rgba(228,243,236,.95)']); ctx.fill();
      ctx.lineWidth = S(2); ctx.strokeStyle = '#1d6e58'; ctx.stroke();
      const pb = { x: S(p.textX + 10), y: S(p.y + 6), w: S(p.textW - 20), h: S(p.h - 12) };
      const ft = fitText(ctx, card.pendulum.text, pb, TEXT_F, 15, 8, { u });
      ctx.fillStyle = '#111'; ctx.textBaseline = 'alphabetic';
      let yy = pb.y + ft.lh * 0.85;
      ft.lines.forEach((ln) => { ctx.fillText(ln, pb.x, yy); yy += ft.lh; });
    }

    // セット番号・レアリティ略号
    ctx.save();
    ctx.font = '700 ' + S(17) + 'px ' + SANS;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = dark || of ? '#eeeeee' : '#111';
    if (of) { ctx.shadowColor = '#000'; ctx.shadowBlur = S(3); }
    const sy = card.pendulum ? 615 : L.setRow.y - 7;
    ctx.globalAlpha = 0.85;
    ctx.fillText(rarity.abbr, S(card.pendulum ? 44 : L.art.x), S(sy));
    ctx.textAlign = 'right'; ctx.globalAlpha = 1;
    ctx.fillText(card.setCode, S(card.pendulum ? 546 : L.art.x + L.art.w), S(sy));
    ctx.restore();

    // テキスト欄
    const tb = L.textBox;
    ctx.save();
    if (of) { ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = S(16); ctx.shadowOffsetY = S(-6); }
    rr(ctx, S(tb.x), S(tb.y), S(tb.w), S(tb.h), S(3));
    ctx.fillStyle = lin(ctx, 0, S(tb.y), 0, S(tb.y + tb.h), ['#f5eedb', '#ece1c4']);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = S(of ? 4 : 3);
    ctx.strokeStyle = of ? fb : goldish ? '#b8892a' : rarity.frame === 'platinum' ? '#8e98a3' : '#6a5536';
    rr(ctx, S(tb.x) + ctx.lineWidth / 2, S(tb.y) + ctx.lineWidth / 2, S(tb.w) - ctx.lineWidth, S(tb.h) - ctx.lineWidth, S(3)); ctx.stroke();

    ctx.fillStyle = '#111';
    ctx.textBaseline = 'alphabetic';
    if (card.isMonster) {
      ctx.font = '700 ' + S(L.typeLine.size) + 'px ' + TEXT_F;
      ctx.fillText(card.typeLine, S(L.typeLine.x), S(L.typeLine.y));
    }
    const ef = card.isMonster ? L.effect : L.effectST;
    const fullText = (card.materials ? card.materials + '\n' : '') + card.text;
    const fam = TEXT_F;
    const eb = { x: S(ef.x), y: S(ef.y), w: S(ef.w), h: S(ef.h) };
    const ft = fitText(ctx, fullText, eb, fam, ef.size, ef.min, { u, italic: card.flavor });
    const matLines = card.materials ? wrapLines(ctx, card.materials, eb.w).length : 0;
    let y = eb.y + ft.lh * 0.85;
    ft.lines.forEach((ln, i) => {
      ctx.font = (card.flavor ? 'italic ' : '') + (i < matLines ? '700 ' : '400 ') + S(ft.size) + 'px ' + fam;
      if (y < eb.y + eb.h + S(2)) ctx.fillText(ln, eb.x, y);
      y += ft.lh;
    });

    if (card.isMonster) {
      ctx.fillStyle = '#2a2016';
      ctx.fillRect(S(tb.x + 14), S(L.statsLine.y), S(tb.w - 28), S(2));
      ctx.fillStyle = '#111';
      ctx.textAlign = 'right';
      let rightT, rightFont;
      if (card.kind === 'link') { rightT = 'LINK-' + card.link; rightFont = '900 ' + S(L.statsLine.size) + 'px ' + NUM_F; }
      else { rightT = 'DEF/' + card.def; rightFont = '700 ' + S(L.statsLine.size) + 'px ' + NUM_F; }
      ctx.font = rightFont;
      ctx.fillText(rightT, S(tb.x + tb.w - 14), S(L.statsLine.base));
      const dw = ctx.measureText(rightT).width;
      ctx.font = '700 ' + S(L.statsLine.size) + 'px ' + NUM_F;
      ctx.fillText('ATK/' + card.atk, S(tb.x + tb.w - 14) - dw - S(26), S(L.statsLine.base));
      ctx.textAlign = 'left';
    }

    // フッター
    ctx.font = '400 ' + S(L.foot.size) + 'px ' + SANS;
    ctx.fillStyle = dark || of ? 'rgba(238,238,238,.8)' : 'rgba(17,17,17,.75)';
    ctx.fillText('No.' + card.serial, S(40), S(L.foot.base));
    ctx.textAlign = 'right';
    ctx.fillText('オリカメーカー｜非公式ファンメイド', S(550), S(L.foot.base));
    ctx.textAlign = 'left';

    drawSparkles(ctx, card, rarity, W, H, u);
    if (rarity.id !== 'N') {
      ctx.globalCompositeOperation = 'overlay';
      const gl = ctx.createRadialGradient(W * LX, H * LY, 0, W * LX, H * LY, W * 0.7);
      gl.addColorStop(0, 'rgba(255,255,255,.5)'); gl.addColorStop(0.35, 'rgba(255,255,255,.12)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
    rr(ctx, S(1), S(1), W - S(2), H - S(2), S(L.radius));
    ctx.lineWidth = S(2); ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.stroke();
    return c;
  }

  // 複数枚を並べた1枚の画像（パック結果・9枚グリッド）
  // items: [{card, rarity, image?}], opts: {cols, title, subtitle, footer, cardScale, theme}
  function renderSheet(items, opts) {
    opts = opts || {};
    const cols = opts.cols || items.length;
    const rows = Math.ceil(items.length / cols);
    const cs = opts.cardScale || 1;
    const cw = 590 * cs, ch = 860 * cs, gap = Math.round(28 * cs), pad = Math.round(56 * cs);
    const titleH = opts.title ? Math.round(150 * cs) : 0;
    const footH = Math.round(70 * cs);
    const W = pad * 2 + cols * cw + (cols - 1) * gap;
    const H = pad + titleH + rows * ch + (rows - 1) * gap + footH + pad * 0.6;
    const c = document.createElement('canvas');
    c.width = Math.round(W); c.height = Math.round(H);
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#1b1036'); bg.addColorStop(0.5, '#2a1450'); bg.addColorStop(1, '#0d0a1f');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(W / 2, titleH, 0, W / 2, titleH, W * 0.7);
    glow.addColorStop(0, 'rgba(255,204,77,.18)'); glow.addColorStop(1, 'rgba(255,204,77,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    const rng = O.rng.create('sheet|' + (opts.title || ''));
    for (let i = 0; i < 160; i++) {
      ctx.fillStyle = 'rgba(255,255,255,' + rng.float(0.05, 0.4) + ')';
      ctx.beginPath(); ctx.arc(rng.float(0, W), rng.float(0, H), rng.float(0.5, 2.2) * cs, 0, Math.PI * 2); ctx.fill();
    }
    if (opts.title) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      let size = 76 * cs;
      ctx.font = '400 ' + size + 'px ' + NAME_F;
      while (ctx.measureText(opts.title).width > W - pad * 2 && size > 20) { size -= 2; ctx.font = '400 ' + size + 'px ' + NAME_F; }
      const ty = pad + titleH * 0.42;
      ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillText(opts.title, W / 2, ty + 4 * cs);
      ctx.fillStyle = lin(ctx, W * 0.2, 0, W * 0.8, 0, ['#ffe08a', '#ffffff', '#c9a6ff', '#ffe08a']);
      ctx.fillText(opts.title, W / 2, ty);
      if (opts.subtitle) {
        ctx.font = '700 ' + 28 * cs + 'px ' + SANS; ctx.fillStyle = 'rgba(255,255,255,.75)';
        ctx.fillText(opts.subtitle, W / 2, ty + 70 * cs);
      }
    }
    items.forEach((it, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const x = pad + col * (cw + gap), y = pad + titleH + row * (ch + gap);
      ctx.save();
      ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 24 * cs; ctx.shadowOffsetY = 10 * cs;
      if (it.canvas) ctx.drawImage(it.canvas, x, y, cw, ch);
      else ctx.drawImage(renderCard(it.card, it.rarity, it.image, Math.max(1, cs * 1.5)), x, y, cw, ch);
      ctx.restore();
      if (it.label) {
        ctx.font = '700 ' + 22 * cs + 'px ' + SANS; ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillStyle = 'rgba(255,255,255,.85)';
        ctx.fillText(it.label, x + cw / 2, y + ch + 6 * cs);
      }
    });
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = '400 ' + 22 * cs + 'px ' + SANS; ctx.fillStyle = 'rgba(255,255,255,.7)';
    ctx.fillText(opts.footer || '非公式のファンメイドです。', W / 2, H - pad * 0.6 - footH / 2);
    return c;
  }

  function toBlob(canvas) {
    return new Promise((resolve) => { if (canvas.toBlob) canvas.toBlob((b) => resolve(b), 'image/png'); else resolve(null); });
  }
  async function ready(extra) {
    if (!document.fonts) return;
    // 画面に出ていない文字のフォント（unicode-range で分けたもの）も先に読み込んでおく
    const sample = 'あア漢ATK/DEF0123456789' + (extra || '') + (document.body ? document.body.innerText.slice(0, 6000) : '');
    try {
      await Promise.all(['400 20px OricaName', '400 20px OricaText', '700 20px OricaText', '700 20px OricaNum'].map((f) => document.fonts.load(f, sample)));
    } catch (e) { /* フォールバックで描く */ }
    if (document.fonts.ready) await document.fonts.ready;
  }
  function safeName(s) { return String(s || 'card').replace(/[\\/:*?"<>|\s]+/g, '_').slice(0, 30) || 'card'; }
  async function downloadCanvas(c, fname) {
    const blob = await toBlob(c);
    const a = document.createElement('a');
    a.download = fname;
    if (blob) {
      const url = URL.createObjectURL(blob);
      a.href = url; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    } else { a.href = c.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove(); }
    return blob;
  }

  O.exporter = { renderCard, renderSheet, toBlob, ready, safeName, downloadCanvas, drawIcon, wrapLines, drawArtFx, drawCardFx, drawSparkles };
})();

/* real.js */
/* 本物のカード（YGOPRODeck の画像を /api/img で中継）にレアリティの加工を重ねる */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  // 実カード画像（813×1185）を 590×860 の座標に置いたときの各部の位置
  const G = {
    art: { x: 66, y: 152, w: 458, h: 458 },
    artPend: { x: 22, y: 152, w: 546, h: 383 },
    name: { x: 34, y: 36, w: 456, h: 66 },
    text: { x: 36, y: 638, w: 518, h: 176 },
  };
  const artOf = (item) => (item.p ? G.artPend : G.art);
  let listP = null;
  function loadList(url) {
    if (!listP) listP = fetch(O.asset(url || 'data/pack-cards.json')).then((r) => { if (!r.ok) throw new Error('data ' + r.status); return r.json(); });
    return listP;
  }
  const imgUrl = (id) => '/api/img?v=2&id=' + id + '&s=full';
  const cache = new Map();
  function image(id) {
    if (!id) return Promise.resolve(null); // 発売直後でパスワード（画像）がまだ無いカード
    if (!cache.has(id)) {
      cache.set(id, new Promise((res) => {
        const im = new Image(); im.decoding = 'async';
        im.onload = () => res(im); im.onerror = () => { cache.delete(id); res(null); };
        im.src = imgUrl(id);
      }));
    }
    return cache.get(id);
  }

  const lin = (ctx, x0, y0, x1, y1, cols) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); cols.forEach((c, i) => (Array.isArray(c) ? g.addColorStop(c[0], c[1]) : g.addColorStop(i / (cols.length - 1), c))); return g; };
  const NAME_COLORS = {
    silver: [[0, '#ffffff'], [0.35, '#c9d1d9'], [0.52, '#6d7784'], [0.7, '#eef3f7'], [1, '#8e98a3']],
    gold: [[0, '#fff6c8'], [0.35, '#f5cf55'], [0.55, '#a8740e'], [0.75, '#ffe58a'], [1, '#9a6a0a']],
    platinum: [[0, '#ffffff'], [0.35, '#dfe9f5'], [0.55, '#8fa1b6'], [0.75, '#f4f8ff'], [1, '#a9b8cc']],
    ghost: [[0, '#ffffff'], [0.5, '#e6eeff'], [1, '#b8c8e2']],
  };
  const NAME_H = { rainbow: ['#ff4d7d', '#ffc84d', '#5dff8b', '#4dd2ff', '#a77bff', '#ff4dd2'], red20: ['#ff3b3b', '#ffd0d0', '#d81b2a', '#ffffff', '#ff3b3b'], qcs: ['#fff1b8', '#d8a520', '#f2f5f8', '#9aa3ad', '#ffe58a', '#ffffff'] };

  // カード名の文字だけを金・銀・虹などに塗り替える（帯の地色との明るさの差で文字を見分ける）
  function recolorName(ctx, b, style) {
    if (!NAME_COLORS[style] && !NAME_H[style]) return;
    const x = Math.round(b.x), y = Math.round(b.y), w = Math.round(b.w), h = Math.round(b.h);
    let d;
    try { d = ctx.getImageData(x, y, w, h); } catch (e) { return; }
    const px = d.data, n = w * h, lum = new Float32Array(n), hist = new Uint32Array(256);
    for (let i = 0; i < n; i++) { const l = 0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]; lum[i] = l; hist[l | 0]++; }
    let acc = 0, med = 128; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc >= n / 2) { med = v; break; } }
    const g = document.createElement('canvas'); g.width = w; g.height = h;
    const gc = g.getContext('2d');
    gc.fillStyle = NAME_H[style] ? lin(gc, 0, 0, w, 0, NAME_H[style]) : lin(gc, 0, 0, 0, h, NAME_COLORS[style]);
    gc.fillRect(0, 0, w, h);
    const gp = gc.getImageData(0, 0, w, h).data;
    const darkText = med > 110; // 地が明るい＝黒い文字
    for (let i = 0; i < n; i++) {
      const dev = darkText ? med - lum[i] : lum[i] - med;
      const k = Math.max(0, Math.min(1, (dev - 38) / 70));
      if (!k) continue;
      const j = i * 4;
      // 文字の芯は金属色、縁は少し暗くして読みやすく
      const shade = darkText ? 0.78 + 0.22 * k : 1;
      px[j] = px[j] * (1 - k) + gp[j] * shade * k;
      px[j + 1] = px[j + 1] * (1 - k) + gp[j + 1] * shade * k;
      px[j + 2] = px[j + 2] * (1 - k) + gp[j + 2] * shade * k;
    }
    ctx.putImageData(d, x, y);
    // 文字の輪郭をうっすら締める
    ctx.save(); ctx.globalCompositeOperation = 'source-over';
    ctx.restore();
  }

  // 金・プラチナ・ミレニアムの枠：イラスト・名前・テキスト欄以外の地を塗り替える
  function tintFrame(ctx, W, H, u, item, rarity) {
    const f = rarity.frame;
    if (f !== 'gold' && f !== 'platinum' && f !== 'millennium') return;
    const a = artOf(item), t = G.text, nm = G.name;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    [a, t, nm].forEach((r) => ctx.rect(r.x * u + r.w * u, r.y * u, -r.w * u, r.h * u)); // 逆回りで穴を開ける
    ctx.clip('evenodd');
    const cols = f === 'platinum' ? ['#7d8794', '#f4f8ff', '#a9b8cc', '#ffffff', '#8e98a3', '#e0e8f2'] : ['#7a5a12', '#f7e08a', '#b8892a', '#fff2b0', '#a07818', '#f0d27a'];
    ctx.globalCompositeOperation = 'color'; ctx.globalAlpha = 0.9;
    ctx.fillStyle = lin(ctx, 0, 0, W, H, cols); ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'overlay'; ctx.globalAlpha = 0.55;
    ctx.fillStyle = lin(ctx, 0, 0, W, H, cols); ctx.fillRect(0, 0, W, H);
    if (f === 'millennium') {
      ctx.globalAlpha = 0.35; ctx.strokeStyle = '#fff3c4'; ctx.lineWidth = 2 * u;
      for (let s = -H; s < W + H; s += 10 * u) { ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(s + H, H); ctx.moveTo(s, H); ctx.lineTo(s + H, 0); ctx.stroke(); }
    }
    ctx.restore();
  }

  const ART_FILTER = { ghost: 'grayscale(.85) brightness(1.55) contrast(.72)', gold: 'sepia(.35) saturate(1.25) brightness(1.05)', relief: 'sepia(.55) saturate(1.3) contrast(1.15) brightness(1.05)', secret20: 'saturate(1.2) hue-rotate(-8deg)', goldsecret: 'sepia(.3) saturate(1.2)' };

  // 実カード画像の上にレアリティ加工を描く。withFx=false のときは土台だけ（画面では CSS の動く加工を重ねる）
  function paint(img, item, rarity, u, withFx) {
    const E = O.exporter, W = 590 * u, H = 860 * u;
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const rad = 18 * u;
    ctx.save();
    ctx.beginPath(); ctx.roundRect ? ctx.roundRect(0, 0, W, H, rad) : ctx.rect(0, 0, W, H); ctx.clip();
    if (img) ctx.drawImage(img, 0, 0, W, H);
    else fallback(ctx, item, W, H, u);
    const a = artOf(item), ab = { x: a.x * u, y: a.y * u, w: a.w * u, h: a.h * u };
    if (img && ART_FILTER[rarity.art] && 'filter' in ctx) {
      ctx.save(); ctx.beginPath(); ctx.rect(ab.x, ab.y, ab.w, ab.h); ctx.clip();
      ctx.filter = ART_FILTER[rarity.art]; ctx.drawImage(img, 0, 0, W, H); ctx.filter = 'none'; ctx.restore();
    }
    if (img) recolorName(ctx, { x: G.name.x * u, y: G.name.y * u, w: G.name.w * u, h: G.name.h * u }, rarity.nameStyle);
    tintFrame(ctx, W, H, u, item, rarity);
    if (rarity.frame === 'overframe') {
      ctx.save(); ctx.shadowColor = 'rgba(255,229,138,.9)'; ctx.shadowBlur = 16 * u; ctx.strokeStyle = '#fff2b0'; ctx.lineWidth = 3 * u;
      ctx.strokeRect(ab.x, ab.y, ab.w, ab.h); ctx.restore();
    }
    if (withFx && E) {
      E.drawArtFx(ctx, ab, rarity.art, u);
      E.drawCardFx(ctx, W, H, rarity.fx, u);
      E.drawSparkles(ctx, { seed: item.seed }, rarity, W, H, u);
      if (rarity.id !== 'N') {
        ctx.globalCompositeOperation = 'overlay';
        const gl = ctx.createRadialGradient(W * 0.3, H * 0.28, 0, W * 0.3, H * 0.28, W * 0.7);
        gl.addColorStop(0, 'rgba(255,255,255,.45)'); gl.addColorStop(0.35, 'rgba(255,255,255,.1)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gl; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.restore();
    return c;
  }

  // 画像が取れなかったときの文字だけのカード
  function fallback(ctx, item, W, H, u) {
    ctx.fillStyle = lin(ctx, 0, 0, W, H, ['#3a2a18', '#1b1410']); ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = lin(ctx, 0, 0, W, H, ['#c98a4a', '#8a4f1b']); ctx.fillRect(20 * u, 20 * u, W - 40 * u, H - 40 * u);
    ctx.fillStyle = '#0d0b10'; ctx.fillRect(G.art.x * u, G.art.y * u, G.art.w * u, G.art.h * u);
    ctx.fillStyle = '#f5eedb'; ctx.fillRect(G.text.x * u, G.text.y * u, G.text.w * u, G.text.h * u);
    ctx.fillStyle = '#111'; ctx.textBaseline = 'middle';
    let size = 40 * u; ctx.font = '400 ' + size + 'px OricaName, serif';
    while (ctx.measureText(item.name).width > G.name.w * u && size > 14 * u) { size -= u; ctx.font = '400 ' + size + 'px OricaName, serif'; }
    ctx.fillText(item.name, G.name.x * u, (G.name.y + G.name.h / 2) * u);
    ctx.fillStyle = '#ffffff99'; ctx.textAlign = 'center'; ctx.font = '700 ' + 22 * u + 'px sans-serif';
    ctx.fillText(item.id ? '画像を読み込めませんでした' : '画像はまだありません', W / 2, (G.art.y + G.art.h / 2) * u);
    ctx.textAlign = 'left';
  }

  // 画面表示：土台の canvas ＋ CSS の動く加工（オリカと同じクラスを使う）
  function render(el, item, rarity, opts) {
    opts = opts || {};
    el.className = ['card', 'rcard', item.p ? 'rc-pend' : '', 'a-' + rarity.art, 'fx-' + rarity.fx, 'fr-' + rarity.frame, 'r-' + rarity.id, opts.still ? 'still' : 'idle', 'loading'].filter(Boolean).join(' ');
    el.dataset.rarity = rarity.id;
    el.setAttribute('role', 'img');
    el.setAttribute('aria-label', item.name + '（' + rarity.name + '）');
    el.innerHTML = '<div class="rc-base"></div><div class="art-wrap"><div class="art-fx"></div></div><div class="card-fx"></div><div class="sparkles">' +
      O.view.sparkleSpans({ seed: item.seed }, rarity) + '</div><div class="glare"></div>';
    const scale = opts.scale || 1;
    return image(item.id).then((img) => {
      const cv = paint(img, item, rarity, scale, false);
      const base = el.querySelector('.rc-base'); if (base) { base.innerHTML = ''; base.appendChild(cv); }
      el.classList.remove('loading');
      return img;
    });
  }
  async function exportCanvas(item, rarity, scale) { return paint(await image(item.id), item, rarity, scale || 1.5, true); }

  O.real = { loadList, image, paint, render, exportCanvas, imgUrl, G };
})();

/* aiart.js */
/* AIイラスト（試作）：カードの属性・種族・名前から英語のプロンプトを組み立てて画像を作る
   1) Cloudflare Worker（orica-art.geno-orica.workers.dev → Workers AI flux-1-schnell。APIトークン不要・1日の上限つき）
   2) だめなら Pollinations.ai の無料・キー不要の API（ブラウザから直接。1人あたり45秒に1枚まで・右下にロゴ）
   どちらも使えないときは、今までの生成アートのまま */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  const RACE_EN = {
    'ドラゴン族': 'a fearsome dragon', '魔法使い族': 'a mysterious sorcerer in ornate robes holding a staff', '戦士族': 'an armored knight warrior with a sword',
    '獣戦士族': 'a beast warrior, half wolf half man, in battle armor', '獣族': 'a wild mythical beast', '鳥獣族': 'a majestic winged bird beast',
    '悪魔族': 'a sinister horned demon', '天使族': 'a radiant winged angel', '昆虫族': 'a giant armored insect monster', '恐竜族': 'a massive dinosaur',
    '海竜族': 'a colossal sea serpent', '魚族': 'a monstrous armored fish', '水族': 'an elegant water spirit', '炎族': 'a blazing fire elemental',
    '雷族': 'a thunder elemental crackling with lightning', '岩石族': 'a stone golem', '植物族': 'a dark enchanted plant creature', '機械族': 'a giant battle machine robot with glowing core',
    'サイキック族': 'a psychic warrior with telekinetic energy', 'サイバース族': 'a cyber digital entity made of circuits and light', 'アンデット族': 'an undead skeletal lich',
    '幻竜族': 'an ethereal phantom wyrm', '幻神獣族': 'a godlike divine beast of immense scale',
  };
  const ATTR_EN = {
    dark: 'dark shadowy aura, deep purple and black tones', light: 'holy radiant light, gold and white tones', earth: 'earthy rocky battlefield, brown and amber tones',
    water: 'ocean depths, swirling water, blue tones', fire: 'roaring flames and embers, red and orange tones', wind: 'storm winds and swirling clouds, green tones',
    divine: 'divine golden glow, celestial background', spell: 'mystical arcane magic, glowing magic circle, teal tones', trap: 'ominous trap, chains and runes, crimson tones',
  };
  const KIND_EN = {
    fusion: 'fused chimera form', synchro: 'sleek design with glowing energy rings', xyz: 'cosmic black and gold armor', link: 'cybernetic circuit lines',
    ritual: 'ancient ritual altar', pendulum: 'swinging pendulum motif', token: 'small cute creature',
  };
  // 名前の中のカタカナ語 → 英語（見た目のヒント）
  const WORDS = [['ドラゴン', 'dragon'], ['竜', 'dragon'], ['龍', 'dragon'], ['ワイバーン', 'wyvern'], ['マジシャン', 'magician'], ['ウィザード', 'wizard'], ['魔導', 'sorcerer'],
    ['ナイト', 'knight'], ['剣士', 'swordsman'], ['ウルフ', 'wolf'], ['キャット', 'cat'], ['フェニックス', 'phoenix'], ['グリフォン', 'griffin'], ['ホーク', 'hawk'],
    ['デーモン', 'demon'], ['魔王', 'demon king'], ['エンジェル', 'angel'], ['セラフ', 'seraph'], ['ビートル', 'beetle'], ['マンティス', 'mantis'], ['レックス', 'tyrannosaurus'],
    ['リヴァイアサン', 'leviathan'], ['シャーク', 'shark'], ['マーメイド', 'mermaid'], ['イフリート', 'ifrit'], ['ゴーレム', 'golem'], ['ローズ', 'rose'],
    ['ロボ', 'robot'], ['キャノン', 'cannon'], ['ゾンビ', 'zombie'], ['リッチ', 'lich'], ['ファントム', 'phantom'], ['ゴッド', 'god'], ['神', 'god'], ['サムライ', 'samurai'], ['忍', 'ninja']];

  function prompt(card) {
    let subject;
    if (card.kind === 'spell') subject = 'a magical spell scene with a glowing arcane artifact, no characters';
    else if (card.kind === 'trap') subject = 'a sinister trap scene with chains, runes and a dark portal, no characters';
    else subject = RACE_EN[card.race] || 'a fantasy monster';
    const hints = [];
    WORDS.forEach(([ja, en]) => { if (String(card.name).includes(ja) && !hints.includes(en) && hints.length < 2) hints.push(en); });
    const parts = ['original fantasy trading card monster art', subject + (hints.length ? ' (' + hints.join(', ') + ')' : ''), ATTR_EN[card.attribute] || '',
      KIND_EN[card.kind] || '', 'dark fantasy, dramatic lighting, highly detailed digital painting, centered full body, square composition',
      'no text, no letters, no logo, no border, no card frame'];
    return parts.filter(Boolean).join(', ');
  }
  const seedOf = (card) => parseInt(O.rng.hashHex(String(card.seed)).slice(0, 7), 16) % 1000000;

  function loadImage(src, timeout) {
    return new Promise((res, rej) => {
      const im = new Image(); im.crossOrigin = 'anonymous'; im.decoding = 'async';
      const t = setTimeout(() => { im.src = ''; rej(new Error('timeout')); }, timeout || 120000);
      im.onload = () => { clearTimeout(t); res(im); };
      im.onerror = () => { clearTimeout(t); rej(new Error('load')); };
      im.src = src;
    });
  }
  // AIイラストの Worker（CORS で許可したオリジンからだけ使える。Worker 側でも1日の上限と1人あたりの回数制限あり）
  const ART = 'https://orica-art.geno-orica.workers.dev';
  const ART_MAX = 300; // Worker が受け付けるプロンプトの長さ上限
  // Worker は「文字なし・枠なし」などを自分で前に足すので、ここでは省いて上限の長さに収める
  function shortPrompt(p) {
    let s = p.replace(/,\s*no text, no letters, no logo, no border, no card frame$/, '');
    while (s.length > ART_MAX && s.lastIndexOf(', ') > 0) s = s.slice(0, s.lastIndexOf(', '));
    return s.slice(0, ART_MAX);
  }
  let readyP = null;
  const serverReady = () => (readyP = readyP || fetch(ART).then((r) => (r.ok ? r.json() : { ok: false })).then((j) => !!j.ok).catch(() => false));
  async function viaServer(p, seed, force) {
    if (!force && !(await serverReady())) throw new Error('server not ready');
    const r = await fetch(ART, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ prompt: shortPrompt(p), steps: 4 }) });
    if (!r.ok) { const e = new Error('server ' + r.status); e.status = r.status; e.retryAfter = parseInt(r.headers.get('Retry-After'), 10) || 0; throw e; }
    const blob = await r.blob();
    return { image: await loadImage(URL.createObjectURL(blob)), provider: r.headers.get('X-Provider') || 'Cloudflare Workers AI' };
  }
  let lastPoll = 0;
  async function viaPollinations(p, seed) {
    const wait = 46000 - (Date.now() - lastPoll);
    if (lastPoll && wait > 0) { const e = new Error('cooldown'); e.wait = Math.ceil(wait / 1000); throw e; }
    lastPoll = Date.now();
    const url = 'https://image.pollinations.ai/prompt/' + encodeURIComponent(p) + '?width=768&height=768&seed=' + seed + '&safe=true';
    return { image: await loadImage(url, 120000), provider: 'Pollinations.ai' };
  }
  // 戻り値 { image, provider, prompt }
  // まず Cloudflare の Worker。上限・エラーのときはブラウザから直接 Pollinations → それも失敗したら Worker をもう一度試す
  async function generate(card) {
    const p = prompt(card), seed = seedOf(card);
    try { return Object.assign(await viaServer(p, seed), { prompt: p }); }
    catch (e) { /* 未設定・上限・エラーのときは次へ */ }
    try { return Object.assign(await viaPollinations(p, seed), { prompt: p }); }
    catch (e) {
      if (e.wait) throw e; // 待ち時間のお知らせはそのまま
      return Object.assign(await viaServer(p, seed, true), { prompt: p });
    }
  }
  O.aiart = { prompt, generate, seedOf, serverReady };
})();

/* audio.js */
/* 効果音と BGM。外部の音源は使わず、すべて Web Audio API でその場で合成する */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  const LS = window.localStorage;
  const store = {
    get(k, d) { try { const v = LS.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
    set(k, v) { try { LS.setItem(k, v); } catch (e) { /* 保存できなくても動く */ } },
  };
  let ctx = null, master = null, sfxBus = null, bgmBus = null, noiseBuf = null;
  let volume = +store.get('orica-vol', 0.6), muted = store.get('orica-mute', '0') === '1';
  let wantBgm = false, bgmTimer = 0, bgmStep = 0, bgmNext = 0, bgmLevel = 0.5;
  const listeners = [];

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : volume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    bgmBus = ctx.createGain(); bgmBus.gain.value = 0.32 * bgmLevel; bgmBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }
  // ブラウザの決まりで、最初のタップまでは音を出せない
  function unlock() {
    const c = ensure();
    if (!c) return;
    if (c.state === 'suspended') c.resume();
    if (wantBgm && !bgmTimer) startLoop();
  }
  ['pointerdown', 'keydown', 'touchend'].forEach((ev) => window.addEventListener(ev, unlock, { passive: true }));

  const now = () => ctx.currentTime;
  function env(g, t, a, peak, dec, sus, rel, len) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * sus), t + a + dec);
    g.gain.setValueAtTime(Math.max(0.0001, peak * sus), t + len);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + rel);
  }
  function tone(freq, t, len, opt) {
    opt = opt || {};
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = opt.type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t + len);
    if (opt.detune) o.detune.value = opt.detune;
    env(g, t, opt.a || 0.005, opt.vol || 0.3, opt.d || 0.08, opt.s == null ? 0.4 : opt.s, opt.r || 0.15, len);
    let node = g;
    if (opt.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lp; g.connect(f); node = f; }
    o.connect(g); node.connect(opt.bus || sfxBus);
    o.start(t); o.stop(t + len + (opt.r || 0.15) + 0.05);
  }
  function noise(t, len, opt) {
    opt = opt || {};
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = opt.ftype || 'bandpass';
    f.frequency.setValueAtTime(opt.f0 || 1200, t);
    if (opt.f1) f.frequency.exponentialRampToValueAtTime(opt.f1, t + len);
    f.Q.value = opt.q || 1;
    const g = ctx.createGain();
    env(g, t, opt.a || 0.004, opt.vol || 0.3, opt.d || 0.05, opt.s == null ? 0.6 : opt.s, opt.r || 0.08, len);
    s.connect(f); f.connect(g); g.connect(opt.bus || sfxBus);
    s.start(t, Math.random() * 0.5); s.stop(t + len + (opt.r || 0.08) + 0.05);
  }

  const SFX = {
    tap(t) { tone(880, t, 0.03, { vol: 0.08, type: 'triangle', r: 0.05 }); },
    pop(t) { tone(520, t, 0.06, { to: 980, vol: 0.14, type: 'triangle', r: 0.08 }); },
    whoosh(t) { noise(t, 0.28, { f0: 400, f1: 2400, q: 0.8, vol: 0.16, a: 0.06 }); },
    deal(t) { noise(t, 0.12, { f0: 2500, f1: 900, q: 1.2, vol: 0.14 }); tone(300, t, 0.05, { vol: 0.05, type: 'triangle' }); },
    flip(t) { noise(t, 0.09, { f0: 1800, f1: 4200, q: 1.5, vol: 0.2 }); tone(660, t + 0.06, 0.04, { vol: 0.07, type: 'triangle', r: 0.06 }); },
    tear(t) {
      // ビリビリッ：細かい破裂を並べて、最後に開く音
      for (let i = 0; i < 9; i++) noise(t + i * 0.035 + Math.random() * 0.01, 0.03, { f0: 2500 + Math.random() * 2500, q: 3, vol: 0.22, s: 0.2, r: 0.02 });
      noise(t + 0.3, 0.25, { f0: 3000, f1: 700, q: 0.7, vol: 0.22, a: 0.01 });
    },
    swipe(t) { noise(t, 0.06, { f0: 3000, f1: 5000, q: 2, vol: 0.05 }); },
    // 袋を破る音（オリジナルの合成音）：アルミの袋のパリパリ→裂ける音→口が開く低いポン
    bagtear(t) {
      for (let i = 0; i < 16; i++) { const d = i * 0.022 + Math.random() * 0.014; noise(t + d, 0.012 + Math.random() * 0.02, { ftype: 'highpass', f0: 3500 + Math.random() * 4500, q: 0.9, vol: 0.12 + Math.random() * 0.14, s: 0.15, r: 0.015 }); }
      noise(t + 0.06, 0.32, { f0: 5200, f1: 1400, q: 1.6, vol: 0.2, a: 0.01, s: 0.7, r: 0.06 });
      noise(t + 0.12, 0.22, { f0: 2400, f1: 800, q: 4, vol: 0.12, a: 0.02, s: 0.5 });
      for (let i = 0; i < 6; i++) noise(t + 0.36 + i * 0.03 + Math.random() * 0.02, 0.02, { ftype: 'highpass', f0: 6000, q: 0.7, vol: 0.08, s: 0.2, r: 0.02 });
      tone(150, t + 0.38, 0.08, { to: 90, vol: 0.12, type: 'sine', r: 0.12 });
    },
    // カードが1枚すべる音（紙がこすれる短いシュッ＋小さなコツ）
    slide(t) {
      noise(t, 0.11, { f0: 4200, f1: 1600, q: 0.8, vol: 0.09, a: 0.012, s: 0.5, r: 0.05 });
      noise(t + 0.02, 0.07, { ftype: 'lowpass', f0: 900, q: 0.5, vol: 0.05, s: 0.4 });
      tone(1400 + Math.random() * 300, t + 0.1, 0.012, { vol: 0.03, type: 'triangle', r: 0.03 });
    },
    omen(t) { // 裏面が光るときの予兆
      tone(220, t, 0.9, { to: 440, vol: 0.12, type: 'sawtooth', lp: 900, a: 0.3, s: 0.8, r: 0.4 });
      noise(t, 0.9, { f0: 600, f1: 5000, q: 1, vol: 0.06, a: 0.4 });
    },
    rare(t) { // キラーン
      [2093, 2637, 3136, 4186].forEach((f, i) => tone(f, t + i * 0.055, 0.08, { vol: 0.13, r: 0.5, s: 0.5 }));
      tone(5274, t + 0.24, 0.3, { vol: 0.05, r: 0.9, detune: 8 });
    },
    fanfare(t) { // 最高レア用のファンファーレ
      const seq = [[523, 0], [659, 0.12], [784, 0.24], [1047, 0.36]];
      seq.forEach(([f, d]) => { tone(f, t + d, 0.1, { type: 'sawtooth', vol: 0.12, lp: 2600, s: 0.6 }); tone(f / 2, t + d, 0.1, { type: 'square', vol: 0.04, lp: 1200 }); });
      [523, 659, 784, 1047].forEach((f) => tone(f, t + 0.52, 0.9, { type: 'sawtooth', vol: 0.09, lp: 3000, a: 0.02, s: 0.7, r: 0.6, detune: Math.random() * 8 - 4 }));
      SFX.rare(t + 0.55);
    },
  };
  function play(name, delay) {
    if (!ctx || muted || ctx.state !== 'running') { if (!ctx) ensure(); if (!ctx || ctx.state !== 'running' || muted) return; }
    const f = SFX[name];
    if (f) try { f(now() + (delay || 0)); } catch (e) { /* 失敗しても止めない */ }
  }

  // ---- BGM：明るいループ（8小節、約100BPM） ----
  const BPM = 100, STEP = 60 / BPM / 2; // 8分音符
  const CHORDS = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
  const MEL = [76, 74, 72, 74, 76, 79, 76, 74, 72, 71, 72, 74, 72, 69, 67, 69];
  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function bgmTick() {
    if (!ctx) return;
    while (bgmNext < ctx.currentTime + 0.25) {
      const s = bgmStep % 64, bar = Math.floor(s / 8) % 4, ch = CHORDS[bar];
      const t = bgmNext;
      if (s % 8 === 0) ch.forEach((n) => tone(midi(n), t, STEP * 7.5, { type: 'triangle', vol: 0.07, a: 0.08, s: 0.6, r: 0.3, lp: 1600, bus: bgmBus }));
      if (s % 2 === 0) tone(midi(ch[0] - 12), t, STEP * 0.9, { type: 'sine', vol: 0.12, s: 0.5, r: 0.08, bus: bgmBus });
      const arp = ch[(s >> 0) % 3] + 12;
      tone(midi(arp), t, STEP * 0.4, { type: 'square', vol: 0.025, lp: 2200, s: 0.3, r: 0.1, bus: bgmBus });
      if (s >= 32 && s % 2 === 0) tone(midi(MEL[(s - 32) / 2]), t, STEP * 1.6, { type: 'triangle', vol: 0.05, a: 0.02, s: 0.6, r: 0.2, bus: bgmBus });
      if (s % 4 === 2) noise(t, 0.03, { ftype: 'highpass', f0: 7000, vol: 0.04, s: 0.2, r: 0.03, bus: bgmBus });
      bgmStep++;
      bgmNext += STEP;
    }
  }
  function startLoop() {
    if (!ctx || bgmTimer || ctx.state !== 'running') return;
    bgmNext = ctx.currentTime + 0.1;
    bgmTimer = setInterval(bgmTick, 80);
    bgmTick();
  }
  function startBgm() { wantBgm = true; if (ctx && ctx.state === 'running') startLoop(); }
  function stopBgm() { wantBgm = false; clearInterval(bgmTimer); bgmTimer = 0; }

  function setVolume(v) { volume = Math.max(0, Math.min(1, v)); store.set('orica-vol', String(volume)); apply(); }
  function setMuted(m) { muted = !!m; store.set('orica-mute', muted ? '1' : '0'); apply(); }
  function apply() {
    if (master) master.gain.setTargetAtTime(muted ? 0 : volume, ctx.currentTime, 0.03);
    listeners.forEach((f) => f({ volume, muted }));
  }
  function onChange(f) { listeners.push(f); }

  O.audio = {
    play, startBgm, stopBgm, setVolume, setMuted, onChange, unlock,
    get volume() { return volume; }, get muted() { return muted; },
    get running() { return !!ctx && ctx.state === 'running'; }, get bgmPlaying() { return !!bgmTimer; },
  };
})();

/* share.js */
/* 画像の保存・X への投稿・端末の共有シート */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  // X の投稿画面。text に URL とハッシュタグも入れる（文字数の数え方がずれないよう1本の文字列にする）
  function intentUrl(text, url, tags) {
    const t = text + (tags && tags.length ? '\n' + tags.map((h) => '#' + h).join(' ') : '') + (url ? '\n' + url : '');
    return 'https://x.com/intent/post?text=' + encodeURIComponent(t);
  }
  function openX(text, url, tags) {
    const u = intentUrl(text, url, tags);
    const w = window.open(u, '_blank', 'noopener,noreferrer');
    if (!w) location.href = u;
    return u;
  }
  const canShareFiles = () => {
    try { return !!(navigator.canShare && navigator.share && navigator.canShare({ files: [new File([new Blob(['x'], { type: 'image/png' })], 'a.png', { type: 'image/png' })] })); }
    catch (e) { return false; }
  };
  const isMobile = () => window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  // 端末の共有シート（画像つき）。使えなければ false
  async function shareImage(blob, filename, text, url) {
    if (!blob || !canShareFiles()) return false;
    const file = new File([blob], filename, { type: 'image/png' });
    if (!navigator.canShare({ files: [file] })) return false;
    try { await navigator.share({ files: [file], text: text + (url ? '\n' + url : ''), title: document.title }); return true; }
    catch (e) { return e && e.name === 'AbortError'; }
  }
  O.share = { intentUrl, openX, shareImage, canShareFiles, isMobile };
})();

/* ui.js */
/* 共通の見た目：ヘッダーのナビ、音量、動く背景、レア演出、トースト */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const params = new URLSearchParams(location.search);
  const still = params.get('still') === '1';

  function nav(current) {
    const S = O.config.sites;
    const links = ['maker', 'pack', 'nine', 'real9'].map((k) =>
      '<a href="' + S[k].url + '"' + (k === current ? ' aria-current="page" class="on"' : '') + '>' + esc(S[k].short) + '</a>').join('');
    return links + '<a href="' + O.config.rarities + '"' + (current === 'rarities' ? ' aria-current="page" class="on"' : '') + '>レアリティ一覧</a>';
  }
  // 音量アイコン（オリジナルのインラインSVG。0＝消音、1＝小、2＝大）
  const SND_SPK = '<path d="M3 9.2h3.6L11 5.4v13.2l-4.4-3.8H3z" fill="currentColor"/>';
  const SND_SVG = (inner) => '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">' + SND_SPK + inner + '</svg>';
  const SND_ICON = [
    SND_SVG('<path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/>'),
    SND_SVG('<path d="M14.6 9.4a3.6 3.6 0 0 1 0 5.2"/>'),
    SND_SVG('<path d="M14.6 9.4a3.6 3.6 0 0 1 0 5.2"/><path d="M17.4 6.6a7.6 7.6 0 0 1 0 10.8"/>')
  ];
  function soundControls() {
    const wrap = document.createElement('div');
    wrap.className = 'sound';
    wrap.innerHTML = '<button type="button" class="snd-btn" aria-label="音を消す"></button><input type="range" min="0" max="100" step="5" aria-label="音量">';
    const btn = wrap.querySelector('button'), range = wrap.querySelector('input');
    const sync = () => {
      const a = O.audio;
      const lvl = a.muted || a.volume === 0 ? 0 : a.volume < 0.4 ? 1 : 2;
      if (btn.dataset.lvl !== String(lvl)) { btn.dataset.lvl = String(lvl); btn.innerHTML = SND_ICON[lvl]; }
      btn.setAttribute('aria-label', a.muted ? '音を出す' : '音を消す');
      btn.setAttribute('aria-pressed', a.muted ? 'true' : 'false');
      range.value = Math.round(a.volume * 100);
    };
    btn.addEventListener('click', () => { O.audio.unlock(); O.audio.setMuted(!O.audio.muted); });
    range.addEventListener('input', () => { O.audio.unlock(); O.audio.setVolume(range.value / 100); if (O.audio.muted && range.value > 0) O.audio.setMuted(false); });
    O.audio.onChange(sync); sync();
    return wrap;
  }
  // ヘッダーとナビを差し込む
  function mountChrome(current) {
    const h = document.querySelector('.app-header');
    if (h) {
      const n = document.createElement('nav'); n.className = 'site-nav'; n.setAttribute('aria-label', 'サイト一覧'); n.innerHTML = nav(current);
      h.insertBefore(n, h.firstChild);
      if (O.audio) h.appendChild(soundControls());
    }
    const f = document.querySelector('.site-links');
    if (f) f.innerHTML = nav(current);
    if (!still && !reduced) background();
    else document.documentElement.classList.add('still-mode');
  }

  // ---- 動く背景（光の粒と、ゆっくり流れる光の帯） ----
  function background() {
    const c = document.createElement('canvas');
    c.className = 'bg-canvas'; c.setAttribute('aria-hidden', 'true');
    document.body.prepend(c);
    const ctx = c.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    const pts = [];
    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = c.width = Math.round(innerWidth * dpr); H = c.height = Math.round(innerHeight * dpr);
      c.style.width = innerWidth + 'px'; c.style.height = innerHeight + 'px';
    };
    resize(); addEventListener('resize', resize);
    const N = Math.min(90, Math.round(innerWidth * innerHeight / 14000));
    for (let i = 0; i < N; i++) pts.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + 0.4, v: Math.random() * 0.02 + 0.005, p: Math.random() * 6.28, h: [45, 270, 320, 190][i % 4] });
    let mx = 0.5, my = 0.5;
    addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth; my = e.clientY / innerHeight; }, { passive: true });
    let last = performance.now(), run = true;
    document.addEventListener('visibilitychange', () => { run = !document.hidden; if (run) { last = performance.now(); requestAnimationFrame(frame); } });
    function frame(t) {
      if (!run) return;
      const dt = Math.min(0.05, (t - last) / 1000); last = t;
      ctx.clearRect(0, 0, W, H);
      const s = t / 1000;
      [[0.2 + Math.sin(s * 0.13) * 0.15, 0.25 + Math.cos(s * 0.1) * 0.1, '#6a3fd055'], [0.8 + Math.cos(s * 0.11) * 0.12, 0.7 + Math.sin(s * 0.09) * 0.12, '#ff5fa244'], [mx, my, '#ffcc4d22']].forEach(([x, y, col]) => {
        const g = ctx.createRadialGradient(x * W, y * H, 0, x * W, y * H, Math.max(W, H) * 0.45);
        g.addColorStop(0, col); g.addColorStop(1, '#00000000');
        ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      });
      ctx.globalCompositeOperation = 'lighter';
      pts.forEach((p) => {
        p.y -= p.v * dt; p.x += Math.sin(s * 0.5 + p.p) * 0.0006;
        if (p.y < -0.02) { p.y = 1.02; p.x = Math.random(); }
        const a = 0.35 + 0.35 * Math.sin(s * 2 + p.p);
        ctx.fillStyle = 'hsla(' + p.h + ',100%,80%,' + a.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r * dpr, 0, 6.283); ctx.fill();
      });
      ctx.globalCompositeOperation = 'source-over';
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // ---- レア演出 ----
  let celeTimer = 0;
  function celebrate(rarity, shakeEl) {
    const tier = O.gen.celebrationTier(rarity);
    if (!tier || still) return tier;
    let c = document.getElementById('celebrate');
    if (!c) { c = document.createElement('div'); c.id = 'celebrate'; document.body.appendChild(c); }
    c.innerHTML = '';
    c.className = 'celebrate t' + tier;
    c.hidden = false;
    const flash = document.createElement('div'); flash.className = 'flash'; c.appendChild(flash);
    if (tier >= 2) {
      const rays = document.createElement('div'); rays.className = 'rays'; c.appendChild(rays);
    }
    const banner = document.createElement('div'); banner.className = 'banner';
    banner.innerHTML = '<small>' + (tier === 3 ? '超々激レア' : tier === 2 ? '超激レア' : 'キラカード') + '</small>' + esc(rarity.name) + '！';
    c.appendChild(banner);
    const n = tier === 3 ? 110 : tier === 2 ? 70 : 28;
    const colors = ['#ff6b8b', '#ffd36b', '#8bff9b', '#6be4ff', '#b78bff', '#ffffff'];
    for (let i = 0; i < n; i++) {
      const b = document.createElement('i'); b.className = 'bit';
      const a = Math.random() * Math.PI * 2, d = 120 + Math.random() * (tier >= 2 ? 380 : 220);
      b.style.setProperty('--dx', Math.cos(a) * d + 'px'); b.style.setProperty('--dy', Math.sin(a) * d + 'px');
      b.style.setProperty('--rot', (Math.random() * 720 - 360) + 'deg');
      b.style.background = colors[i % colors.length]; b.style.animationDelay = Math.random() * 0.15 + 's';
      c.appendChild(b);
    }
    if (O.audio) O.audio.play(tier >= 2 ? 'fanfare' : 'rare');
    if (tier >= 2 && shakeEl) { shakeEl.classList.remove('shake'); void shakeEl.offsetWidth; shakeEl.classList.add('shake'); }
    clearTimeout(celeTimer);
    celeTimer = setTimeout(() => { c.hidden = true; c.innerHTML = ''; if (shakeEl) shakeEl.classList.remove('shake'); }, tier >= 2 ? 2600 : 1600);
    return tier;
  }

  function toast(msg) {
    let t = document.getElementById('toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('on'), 2200);
  }
  async function busy(btn, label, fn) {
    const old = btn.innerHTML; btn.disabled = true; btn.textContent = label;
    try { return await fn(); } finally { btn.disabled = false; btn.innerHTML = old; }
  }
  function tiltButton(btn, tilt) {
    const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    if (!btn) return;
    if (tilt.needsPermission && coarse) {
      btn.hidden = false;
      btn.addEventListener('click', () => tilt.enableOrientation().then((ok) => { btn.textContent = ok ? '傾きオン' : '傾きは使えません'; btn.disabled = true; }));
    } else if (coarse) tilt.enableOrientation();
  }

  O.ui = { mountChrome, celebrate, toast, busy, esc, still, params, reduced, tiltButton };
})();

;
/* drag9.js */
/* 9マスのドラッグ＆ドロップ（私を構成する9枚・本物カードで9枚で共通。sites/real9/drag9.js と sites/nine/drag9.js は同じ中身）
   HTML5 の drag API は使わず、Pointer Events で動かす（スマホの指でも同じ動き）。
   ・マウス：押して 6px 動かしたらドラッグ開始。動かさずに離せば、今までどおりのタップ（クリック）
   ・タッチ：スクロールしない向き（touch-action が pan-x なら縦、pan-y なら横）へスワイプすると、すぐドラッグ開始。
     スクロールする向きへ動かしたときはスクロール。0.2秒押したままにしても始まる。ドラッグ中はページをスクロールさせない
   ・マスへ向けて素早くはじいて離すと、opt.flickTo() のマスへ飛んでいく
   ・カードが指について動き、落とせるマスが光る。離すとマスへ吸いつき、外へ落とせば元の場所へ戻る（removable のときは外す） */
(function () {
  'use strict';
  const O = (window.Orica = window.Orica || {});
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const HOLD = 200, SLOP = 6;

  function attach(opt) {
    // opt: { board, cellSel, sources:[{root, sel, kind}], idOf(el), canDrag(el, kind), drop({kind, from, id, to, el}), removable }
    let s = null, armed = null, blockClick = false;
    const cells = () => [...opt.board.querySelectorAll(opt.cellSel)];
    // スクロールに使われない向き。'x'＝横、'y'＝縦、'xy'＝両方、''＝なし（長押しだけ）
    const freeAxis = (el) => { const t = getComputedStyle(el).touchAction || ''; return t === 'none' ? 'xy' : t === 'pan-x' ? 'y' : t === 'pan-y' ? 'x' : ''; };

    function down(e, kind) {
      if (s || armed || (e.button && e.button > 0)) return;
      const el = e.target.closest(kind === 'slot' ? opt.cellSel : opt.poolSel);
      if (!el || e.target.closest('.tools, .reroll, .no-drag') || !opt.canDrag(el, kind)) return;
      armed = { el, kind, id: e.pointerId, x: e.clientX, y: e.clientY, type: e.pointerType, free: freeAxis(el), t: 0 };
      if (e.pointerType !== 'mouse') {
        armed.t = setTimeout(() => { if (armed) { start(armed, armed.x, armed.y); if (navigator.vibrate) try { navigator.vibrate(8); } catch (err) { /* なくてよい */ } } }, HOLD);
      }
    }
    function move(e) {
      if (armed && e.pointerId === armed.id && !s) {
        const d = Math.hypot(e.clientX - armed.x, e.clientY - armed.y);
        if (armed.type === 'mouse') { if (d > SLOP) start(armed, e.clientX, e.clientY); }
        else if (d > 8) {
          const axis = Math.abs(e.clientX - armed.x) > Math.abs(e.clientY - armed.y) ? 'x' : 'y';
          if (armed.free.includes(axis)) start(armed, e.clientX, e.clientY);
          else { clearTimeout(armed.t); armed = null; } // スクロールの向き
        }
      }
      if (!s || e.pointerId !== s.id) return;
      e.preventDefault();
      follow(e.clientX, e.clientY);
    }
    function start(a, x, y) {
      clearTimeout(a.t); armed = null;
      if (opt.onStart) opt.onStart(a.kind);
      const vis = a.el.querySelector(opt.visualSel || 'img, .fb, .card-stage, .thumb') || a.el;
      const vr = vis.getBoundingClientRect();
      const g = document.createElement('div'); g.className = 'drag-ghost';
      const inner = vis.cloneNode(true);
      inner.querySelectorAll('canvas').forEach((c, k) => { const src = vis.querySelectorAll('canvas')[k]; if (src) { c.width = src.width; c.height = src.height; c.getContext('2d').drawImage(src, 0, 0); } });
      g.appendChild(inner);
      Object.assign(g.style, { width: vr.width + 'px', height: vr.height + 'px', left: '0px', top: '0px' });
      document.body.appendChild(g);
      s = { el: a.el, kind: a.kind, id: a.id, ox: x - vr.left, oy: y - vr.top, w: vr.width, h: vr.height, x, y, lx: x, vx: 0, trail: [], ghost: g, hot: null, from: a.kind === 'slot' ? cells().indexOf(a.el) : -1, vis };
      a.el.classList.add('drag-src'); opt.board.classList.add('dragging'); document.documentElement.classList.add('is-dragging');
      if (O.audio) O.audio.play('pop');
      follow(x, y);
      requestAnimationFrame(() => g.classList.add('lift'));
    }
    function follow(x, y) {
      s.vx = s.vx * 0.7 + (x - s.lx) * 0.3; s.lx = x; s.x = x; s.y = y;
      const now = performance.now(); s.trail.push([now, x, y]); while (s.trail.length > 2 && now - s.trail[0][0] > 90) s.trail.shift();
      const rot = Math.max(-14, Math.min(14, s.vx * 1.2));
      s.ghost.style.transform = 'translate(' + (x - s.ox) + 'px,' + (y - s.oy) + 'px) rotate(' + rot.toFixed(1) + 'deg)';
      s.ghost.style.visibility = 'hidden';
      const under = document.elementFromPoint(x, y);
      s.ghost.style.visibility = '';
      const cell = under && under.closest ? under.closest(opt.cellSel) : null;
      const hot = cell && opt.board.contains(cell) ? cell : nearCell(x, y);
      if (hot !== s.hot) {
        if (s.hot) s.hot.classList.remove('drop-hot');
        s.hot = hot;
        if (hot && hot !== s.el) { hot.classList.add('drop-hot'); if (O.audio) O.audio.play('tap'); }
      }
      const out = !hot && s.kind === 'slot';
      s.ghost.classList.toggle('will-remove', out && !!opt.removable);
      s.ghost.classList.toggle('will-return', out && !opt.removable);
    }
    // マスのすき間や、盤のすぐ外で離しても、いちばん近いマスに入れる
    function nearCell(x, y) {
      const b = opt.board.getBoundingClientRect(), m = 12;
      if (x < b.left - m || x > b.right + m || y < b.top - m || y > b.bottom + m) return null;
      let best = null, bd = Infinity;
      cells().forEach((c) => { const r = c.getBoundingClientRect(), d = Math.hypot(x - (r.left + r.right) / 2, y - (r.top + r.bottom) / 2); if (d < bd) { bd = d; best = c; } });
      return best;
    }
    // 盤のほうへ素早くはじいたか
    function flicked(st) {
      const a = st.trail[0], z = st.trail[st.trail.length - 1], dt = performance.now() - a[0];
      const vx = (z[1] - a[1]) / Math.max(16, dt), vy = (z[2] - a[2]) / Math.max(16, dt), v = Math.hypot(vx, vy);
      const b = opt.board.getBoundingClientRect(), dx = (b.left + b.right) / 2 - st.x, dy = (b.top + b.bottom) / 2 - st.y;
      return v > 0.3 && (vx * dx + vy * dy) / (v * (Math.hypot(dx, dy) || 1)) > 0.7;
    }
    function fly(rect, cls, done) {
      const g = s.ghost;
      g.classList.add('settle'); if (cls) g.classList.add(cls);
      if (rect) g.style.transform = 'translate(' + rect.left + 'px,' + rect.top + 'px) scale(' + (rect.width / s.w).toFixed(3) + ',' + (rect.height / s.h).toFixed(3) + ')';
      setTimeout(() => { g.remove(); done && done(); }, reduced ? 0 : 260);
    }
    function up(e) {
      if (armed && e.pointerId === armed.id) { clearTimeout(armed.t); armed = null; }
      if (!s || e.pointerId !== s.id) return;
      e.preventDefault();
      const st = s; s = null; blockClick = true; setTimeout(() => (blockClick = false), 50);
      document.documentElement.classList.remove('is-dragging'); opt.board.classList.remove('dragging');
      if (st.hot) st.hot.classList.remove('drop-hot');
      const fin = () => st.el.classList.remove('drag-src');
      let to = st.hot ? cells().indexOf(st.hot) : -1;
      if (to < 0 && st.kind === 'pool' && opt.flickTo && e.type !== 'pointercancel' && flicked(st)) { to = opt.flickTo(); if (to >= 0) st.hot = cells()[to]; }
      s = st;
      if (e.type === 'pointercancel') { fly(st.vis.getBoundingClientRect(), 'back', () => { fin(); }); s = null; return; }
      if (to >= 0 && to !== st.from) {
        const vis = st.hot.querySelector(opt.visualSel || 'img, .fb, .card-stage, .plus') || st.hot;
        const tr = st.hot.getBoundingClientRect(), vr = vis.getBoundingClientRect();
        fly(vr.width ? vr : tr, 'snap', () => { fin(); opt.drop({ kind: st.kind, from: st.from, id: opt.idOf(st.el), to, el: st.el }); const c = cells()[to]; if (c) { c.classList.remove('snapped'); void c.offsetWidth; c.classList.add('snapped'); setTimeout(() => c.classList.remove('snapped'), 600); } });
      } else if (to < 0 && st.kind === 'slot' && opt.removable) {
        const r = { left: st.x - st.ox, top: st.y - st.oy + 40, width: st.w * 0.5, height: st.h * 0.5 };
        fly(r, 'gone', () => { fin(); opt.drop({ kind: 'slot', from: st.from, id: opt.idOf(st.el), to: -1, el: st.el }); });
      } else {
        fly(st.vis.getBoundingClientRect(), 'back', () => { fin(); if (O.audio) O.audio.play('whoosh'); });
      }
      s = null;
    }
    const tm = (e) => { if (s) e.preventDefault(); };
    opt.board.addEventListener('pointerdown', (e) => down(e, 'slot'));
    (opt.pools || []).forEach((p) => p.addEventListener('pointerdown', (e) => down(e, 'pool')));
    window.addEventListener('pointermove', move, { passive: false });
    window.addEventListener('pointerup', up, { passive: false });
    window.addEventListener('pointercancel', (e) => { if (armed && e.pointerId === armed.id) { clearTimeout(armed.t); armed = null; } if (s && e.pointerId === s.id) up(e); });
    window.addEventListener('touchmove', tm, { passive: false });
    // ドラッグのあとのクリック（タップ扱い）は無視する。長押しのメニューも出さない
    document.addEventListener('click', (e) => { if (blockClick) { e.stopPropagation(); e.preventDefault(); blockClick = false; } }, true);
    document.addEventListener('contextmenu', (e) => { if (s || armed) e.preventDefault(); });
    return { get active() { return !!s; } };
  }
  O.drag9 = { attach };
})();

;
/* nine.js */
/* 私を構成する9枚（オリカ版） */
(function () {
  'use strict';
  const O = window.Orica;
  const $ = (id) => document.getElementById(id);
  const { esc, still, params } = O.ui;
  const SITE = O.config.sites.nine;
  O.ui.mountChrome('nine');
  const els = { form: $('form'), name: $('in-name'), hint: $('parse-hint'), wrap: $('board-wrap'), title: $('board-title'), board: $('board'),
    save: $('btn-save'), share: $('btn-share'), sheet: $('btn-sheet'), all: $('btn-all') };
  const ID9 = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  // order[マスの位置] = カード番号。カード（種類・引き直し回数）はドラッグで場所を変えても同じものがついて動く
  const state = { parsed: null, kinds: [], rolls: ID9.map(() => 0), order: ID9.slice(), picked: -1, cells: [] };
  if (O.share.canShareFiles() && O.share.isMobile()) els.sheet.hidden = false;

  const keyOf = (p) => (p.kind === 'x' ? '@' + p.handle : p.display);
  const label = (p) => (p.kind === 'x' ? '@' + p.handle : p.display);
  function hintUpdate() {
    const v = els.name.value.trim();
    if (!v) { els.hint.textContent = ''; return; }
    const p = O.gen.parseInput(v);
    els.hint.textContent = p.ok ? '「' + label(p) + 'を構成する9枚」を作ります' : p.error;
    els.hint.className = 'hint ' + (p.ok ? 'ok' : 'err');
  }
  els.name.addEventListener('input', hintUpdate);

  // マスごとの種類：名前から決まる並び（色々な種類が混ざるように）
  function kindsFor(p) {
    const r = O.rng.create('nine-kinds|' + keyOf(p));
    const base = O.data.ALL_KINDS_ORDER.filter((k) => k !== 'token');
    const pick = r.shuffle(base.slice()).slice(0, 8);
    pick.push(r.chance(0.5) ? 'effect' : r.pick(['spell', 'trap', 'token']));
    return r.shuffle(pick);
  }
  function cellData(i) {
    const p = state.parsed, k = state.rolls[i];
    const card = O.gen.generate(p, '', { kind: state.kinds[i], salt: 'nine:' + i + '@' + k });
    const rarity = O.gen.rarityFromSeed('nine|' + keyOf(p) + '|' + i + '@' + k);
    return { card, rarity };
  }
  function renderCell(pos, animate) {
    const i = state.order[pos];
    const it = state.cells[pos] = cellData(i);
    let cell = els.board.children[pos];
    if (!cell) {
      cell = document.createElement('div'); cell.className = 'cell'; cell.tabIndex = 0;
      cell.innerHTML = '<button class="reroll" type="button" aria-label="' + (pos + 1) + '枚目を引き直す">↻</button><div class="card-stage mini"><div></div></div><div class="cap"></div>';
      cell.querySelector('.reroll').addEventListener('click', (e) => { e.stopPropagation(); reroll(pos); });
      cell.addEventListener('click', (e) => onCell(pos, e));
      cell.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === cell) { e.preventDefault(); onCell(pos, e); } });
      els.board.appendChild(cell);
    }
    cell.dataset.id = i;
    cell.setAttribute('aria-label', (pos + 1) + '枚目：' + it.card.name);
    const draw = () => {
      O.view.render(cell.querySelector('.card-stage > div'), it.card, it.rarity, { still, artScale: 1 });
      const cap = cell.querySelector('.cap');
      cap.textContent = it.card.kindLabel + '・' + it.rarity.name; cap.className = 'cap' + (O.gen.celebrationTier(it.rarity) ? ' hi' : '');
    };
    if (animate && !still) {
      cell.classList.remove('flipping'); void cell.offsetWidth; cell.classList.add('flipping');
      O.audio.play('flip');
      setTimeout(draw, 300);
      setTimeout(() => { cell.classList.remove('flipping'); if (O.gen.celebrationTier(it.rarity) >= 2) O.ui.celebrate(it.rarity, els.board); else if (O.gen.celebrationTier(it.rarity)) O.audio.play('rare'); }, 620);
    } else draw();
  }
  function reroll(pos) { state.rolls[state.order[pos]]++; renderCell(pos, true); syncUrl(); }
  // 並べ替え：ドラッグ（drag9.js）か、タップで1枚選んでからもう1枚をタップ
  function markPicked() { [...els.board.children].forEach((c, k) => c.classList.toggle('picked', k === state.picked)); }
  function swapPos(a, b) {
    const t = state.order[a]; state.order[a] = state.order[b]; state.order[b] = t;
    renderCell(a, false); renderCell(b, false);
    O.audio.play('deal'); syncUrl();
  }
  function onCell(pos, e) {
    if (e.target.closest && e.target.closest('.reroll')) return;
    O.audio.play('tap');
    if (state.picked >= 0 && state.picked !== pos) { const a = state.picked; state.picked = -1; markPicked(); swapPos(a, pos); bump(pos); bump(a); return; }
    state.picked = state.picked === pos ? -1 : pos; markPicked();
    if (state.picked >= 0) O.ui.toast('入れ替えたいマスをタップ（ドラッグでも動かせます）');
  }
  function bump(pos) { const c = els.board.children[pos]; if (!c || still) return; c.classList.remove('snapped'); void c.offsetWidth; c.classList.add('snapped'); setTimeout(() => c.classList.remove('snapped'), 600); }
  if (O.drag9) O.drag9.attach({
    board: els.board, cellSel: '.cell', pools: [], visualSel: '.card-stage',
    idOf: (el) => +el.dataset.id, canDrag: () => true,
    drop: (d) => { state.picked = -1; markPicked(); if (d.to >= 0) swapPos(d.from, d.to); },
  });
  function build(p, rolls, animate, order) {
    state.parsed = p; state.kinds = kindsFor(p); state.rolls = rolls || ID9.map(() => 0); state.order = order || ID9.slice(); state.picked = -1;
    els.board.innerHTML = ''; els.wrap.hidden = false;
    els.title.textContent = label(p) + 'を構成する9枚';
    for (let i = 0; i < 9; i++) {
      renderCell(i, false);
      const c = els.board.children[i];
      if (animate && !still) { c.classList.add('pop-in'); c.style.animationDelay = i * 0.08 + 's'; setTimeout(() => O.audio.play('deal'), i * 80); }
    }
    if (animate) {
      const b = state.cells.reduce((a, x) => (x.rarity.weight < a.rarity.weight ? x : a));
      setTimeout(() => O.ui.celebrate(b.rarity, els.board), 900);
    }
    syncUrl();
  }
  function query() {
    const q = { name: els.name.value.trim(), r: state.rolls.join('.') };
    if (state.order.some((v, k) => v !== k)) q.o = state.order.join('');
    return new URLSearchParams(q).toString();
  }
  function syncUrl() { history.replaceState(null, '', '?' + query()); }
  els.form.addEventListener('submit', (e) => {
    e.preventDefault();
    const p = O.gen.parseInput(els.name.value);
    if (!p.ok) { hintUpdate(); els.name.focus(); return; }
    build(p, null, true);
  });
  els.all.addEventListener('click', () => { for (let i = 0; i < 9; i++) { state.rolls[state.order[i]]++; setTimeout(() => renderCell(i, true), i * 60); } setTimeout(syncUrl, 700); });

  const shareUrl = () => SITE.url + '?' + query();
  function shareText() {
    const b = state.cells.reduce((a, x) => (x.rarity.weight < a.rarity.weight ? x : a));
    return '【私を構成する9枚】' + label(state.parsed) + 'を構成する9枚のオリカを作った！いちばんのレアは「' + b.card.name + '」（' + b.rarity.name + '）';
  }
  async function makeCanvas() {
    await O.exporter.ready();
    return O.exporter.renderSheet(state.cells, { cols: 3, title: label(state.parsed) + 'を構成する9枚', subtitle: 'オリカ版｜' + SITE.url.replace(/^https?:\/\//, '').replace(/\/$/, ''), cardScale: 0.6 });
  }
  const fileName = () => 'orica_9_' + O.exporter.safeName(label(state.parsed)) + '.png';
  els.save.addEventListener('click', () => O.ui.busy(els.save, '書き出し中…', async () => {
    try { await O.exporter.downloadCanvas(await makeCanvas(), fileName()); O.audio.play('pop'); O.ui.toast('画像を保存しました'); }
    catch (err) { console.warn(err); O.ui.toast('画像の書き出しに失敗しました'); }
  }));
  els.share.addEventListener('click', () => O.share.openX(shareText(), shareUrl(), [O.config.hashtag, '私を構成する9枚']));
  els.sheet.addEventListener('click', () => O.ui.busy(els.sheet, '準備中…', async () => {
    const blob = await O.exporter.toBlob(await makeCanvas());
    const ok = await O.share.shareImage(blob, fileName(), shareText() + '\n#私を構成する9枚', shareUrl());
    if (!ok) O.share.openX(shareText(), shareUrl(), [O.config.hashtag, '私を構成する9枚']);
  }));
  O.view.attachTilt(els.board, () => null);

  const qn = params.get('name');
  if (qn) {
    els.name.value = qn; hintUpdate();
    const p = O.gen.parseInput(qn);
    if (p.ok) {
      const r = (params.get('r') || '').split('.').map((x) => Math.max(0, Math.min(9999, parseInt(x, 10) || 0)));
      while (r.length < 9) r.push(0);
      const o = (params.get('o') || '').split('').map(Number);
      const okOrder = o.length === 9 && ID9.every((k) => o.indexOf(k) >= 0);
      build(p, r.slice(0, 9), false, okOrder ? o : null);
    }
  }
  O.app = { state, shareText, shareUrl, makeCanvas, reroll };
})();
