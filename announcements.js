// =========================================================================
// 前田事務處（MAEDA OFFICE）官方公告、門市據點與商品圖鑑設定檔
// 日後想新增、修改或刪除公告、門市或商品資訊，直接編輯此檔案即可！
// （此檔案不會被一鍵同步程式覆蓋）
// =========================================================================

window.SHOP_ANNOUNCEMENTS = [
  {
    date: "2026-12-27",
    tag: "官方公告",
    text: "前田事務處官方網站正式改版上線，整合「驛站」、「銷售部」、「Kogane、黃金之詩」與「寺坂美術館」四大部門資訊。"
  },
  {
    date: "2026-12-26",
    tag: "門市特價",
    text: "格魯卡聖誕村臨時舖限定優惠：「黃金町．乃瀧顏料」特價每個 0.80 VD，歡迎前往選購！"
  },
  {
    date: "2026-12-25",
    tag: "新品熱賣",
    text: "前田事務處銷售部原創旗幟「愛上雷神」、「黃紫臭企鵝」於格魯卡聖誕村熱賣中，每面 10.00 VD。"
  },
  {
    date: "2026-11-05",
    tag: "常駐供應",
    text: "Kogane、黃金之詩 招牌熟成麵包與黃金町周邊於黃金町本舖（/pwarp 黃金町）穩定補貨中。"
  }
];

// 前田事務處・銷售部 獨立門市（前田坂本、格魯卡聖誕村）
window.SALES_BRANCHES = {
  MAEDA_SAKAMOTO: {
    id: "MAEDA_SAKAMOTO",
    name: "Prime Maeda Sakamoto",
    coords: "(-3939, 3700)",
    access: "位於 Prime Maeda Sakamoto 1F，鄰近 VR 坂本車站（坂本前田站）旁；傳送指令 /res tp Maeda 即可抵達。",
    tpCommand: "/res tp Maeda"
  },
  GRUKA_VILLAGE: {
    id: "GRUKA_VILLAGE",
    name: "格魯卡聖誕村",
    coords: "(-336, 840)",
    access: "位於格魯卡聖誕村。"
  }
};

// Kogane、黃金之詩 販售門市（照舊保留三間店）
window.KOGANE_BRANCHES = {
  A: {
    id: "A",
    name: "黃金町本舖",
    coords: "(-3798, 3552)",
    access: "搭乘斯鐵淺藍線於 LB12 黃金町車站下車，或使用傳送指令 /pwarp 黃金町 即可抵達。",
    tpCommand: "/pwarp 黃金町"
  },
  B: {
    id: "B",
    name: "Prime Maeda Sakamoto 小舖",
    coords: "(-3939, 3700)",
    access: "位於 Prime Maeda Sakamoto 1F，鄰近 VR 坂本車站（坂本前田站）旁；傳送指令 /res tp Maeda 即可抵達。",
    tpCommand: "/res tp Maeda"
  },
  C: {
    id: "C",
    name: "格魯卡聖誕村臨時舖",
    coords: "(-336, 840)",
    access: "位於格魯卡聖誕村。"
  }
};

window.PRODUCT_CATALOG = {
  // ===== Kogane、黃金之詩 =====
  "黃金町浪漫.熟成パン": {
    unitPrice: 1.0,
    spec: "經典熟成麵包",
    branches: ["A", "B"],
    desc: "取自黃金町金色麥田與新月塔下收成的麥穗烘焙而成，香氣溫潤、價格親民，是黃金之詩最受歡迎的日常主食。",
    image: { src: "images/roman_bread.jpg", caption: "黃金町金色麥田與新月塔實景" }
  },
  "黃金町時光.百花熟成": {
    unitPrice: 35.0,
    spec: "附魔：耐久 V",
    branches: ["A"],
    desc: "凝聚黃金町時光與百花韻味的頂級熟成麵包，附帶「耐久 V」附魔效果，為店內高單價旗艦典藏商品。",
    image: { src: "images/hyakka_shop.jpg", caption: "黃金町時光.百花熟成 門市展示櫃位" }
  },
  "黃金町川流.熟成之詩": {
    unitPrice: 20.0,
    spec: "附魔：幸運 V",
    branches: ["A"],
    desc: "以黃金町川流為意象打造的特選熟成麵包，附帶「幸運 V」附魔效果，兼具收藏紀念價值與祝福寓意。",
    image: { src: "images/kawaryu_shop.jpg", caption: "黃金町川流.熟成之詩 門市展示櫃位" }
  },
  "黃金町．乃瀧顏料": {
    unitPrice: 1.5,
    specialPrice: {
      branch: "C",
      price: 0.8,
      label: "格魯卡聖誕村臨時舖 特價 0.80 VD / 個"
    },
    spec: "黃金色染料",
    branches: ["A", "B", "C"],
    desc: "呈現溫暖金黃色澤的黃金町特調顏料，適合用於建築裝飾、羊毛與旗幟染色。於格魯卡聖誕村臨時舖另享特惠價。",
    image: { src: "images/notaki_dye.jpg", caption: "黃金町．乃瀧顏料 門市展示框" }
  },
  "Kogane、陽葵": {
    unitPrice: 2.0,
    spec: "向日葵",
    branches: ["A"],
    desc: "在黃金町木造街景前盛開的向陽花朵，象徵陽光與朝氣，為庭園與街角增添明亮氣息。",
    image: { src: "images/kogane_himawari.jpg", caption: "Kogane、陽葵 黃金町實景" }
  },

  // ===== 前田事務處・銷售部 =====
  "黃紫臭企鵝": {
    unitPrice: 10.0,
    spec: "上紫下黃雙眼造型",
    branches: ["GRUKA_VILLAGE"],
    desc: "前田事務處銷售部人氣特色旗幟，以上紫下黃的漸層配色搭配逗趣雙眼設計，辨識度極高。",
    image: { src: "images/penguin_banner.jpg", caption: "黃紫臭企鵝 旗幟實景展示" }
  },
  "愛上雷神": {
    unitPrice: 10.0,
    spec: "左黃右紫雙色造型",
    branches: ["GRUKA_VILLAGE"],
    desc: "前田事務處銷售部經典撞色旗幟，採左黃右紫的俐落對分設計，掛置於街道或建築外牆格外醒目。",
    image: { src: "images/raijin_banner.jpg", caption: "愛上雷神 旗幟實景展示" }
  },
  "儲物箱": {
    unitPrice: 2.0,
    spec: "收納基礎建材",
    branches: ["MAEDA_SAKAMOTO"],
    desc: "前田事務處銷售部常備實用資材，方便倉庫整理與日常物資收納，補貨充足隨買即用。",
    image: { src: "images/chest.jpg", caption: "儲物箱 Prime Maeda Sakamoto 販售櫃位" }
  },
  "杉木告示牌": {
    unitPrice: 1.0,
    spec: "標示裝飾建材",
    branches: ["MAEDA_SAKAMOTO"],
    desc: "沉穩深木色質感的杉木告示牌，適用於商店標價、倉庫分類與建築細節點綴。",
    image: { src: "images/spruce_sign.jpg", caption: "杉木告示牌 Prime Maeda Sakamoto 販售櫃位" }
  }
};

// =========================================================================
// 寺坂美術館（Terasaka Art Museum）館方座標與前田廳館藏清冊
// =========================================================================
window.MUSEUM_INFO = {
  name: "寺坂美術館",
  enName: "Terasaka Art Museum",
  coords: "(-3781, 3631)"
};

window.MUSEUM_COLLECTION = {
  floor1: [
    {
      title: "",
      zone: "攝影展區",
      artist: "wujimjin",
      createdDate: "2026.10.10 攝影",
      collectionDate: "2026.12.27 館藏",
      src: "images/museum/f1_photo_1.jpg"
    },
    {
      title: "",
      zone: "攝影展區",
      artist: "wujimjin",
      createdDate: "2026.9.18 攝影",
      collectionDate: "2026.12.27 館藏",
      src: "images/museum/f1_photo_2.jpg"
    },
    {
      title: "",
      zone: "攝影展區",
      artist: "wujimjin",
      createdDate: "2026.9.18 攝影",
      collectionDate: "2026.12.27 館藏",
      src: "images/museum/f1_photo_3.jpg"
    },
    {
      title: "夕陽小憩",
      zone: "攝影展區",
      artist: "MMeteorM",
      createdDate: "2026.10.8 攝影",
      collectionDate: "2026.12.28 館藏",
      src: "images/museum/f1_sunset_break.jpg"
    },
    {
      title: "静寂の社",
      zone: "攝影展區",
      artist: "MMeteorM",
      createdDate: "2026.10.8 攝影",
      collectionDate: "2026.12.28 館藏",
      description: "宮地嶽神社樓門",
      src: "images/museum/f1_silent_shrine.jpg"
    },
    {
      title: "紅衣大炮",
      zone: "手工展區",
      artist: "officer_allen",
      createdDate: "",
      collectionDate: "2026.12.27 館藏",
      src: "images/museum/f1_cannon.jpg"
    }
  ],
  floor2: [
    {
      title: "老近衛軍",
      zone: "素描",
      artist: "Robert•Landrito",
      createdDate: "2026.12.27 繪製",
      collectionDate: "2026.12.27 館藏",
      src: "images/museum/f2_old_guard.jpg"
    },
    {
      title: "堀京子",
      zone: "素描",
      artist: "OMgIDiedw",
      createdDate: "2024.03.06 繪製",
      collectionDate: "2026.12.28 館藏",
      description: "堀感冒了 希望宮村多陪在旁邊",
      note: "此圖為描摹作品",
      src: "images/museum/f2_hori_kyoko.jpg"
    },
    {
      title: "炮擊前的準備",
      zone: "素描",
      artist: "Robert•Landrito",
      createdDate: "2026.12.28 繪製",
      collectionDate: "2026.12.28 館藏",
      description: "這他媽葡萄彈？",
      src: "images/museum/f2_prep_before_shelling.jpg"
    },
    {
      title: "無題01",
      zone: "素描",
      artist: "狐娘",
      createdDate: "",
      collectionDate: "2026.12.28 館藏",
      description: "此圖表達了作者上課沒事做的閒情逸致",
      src: "images/museum/f2_untitled_01.jpg"
    },
    {
      title: "來抗疫的醫師",
      zone: "素描",
      artist: "Robert•Landrito",
      createdDate: "",
      collectionDate: "2026.12.29 館藏",
      src: "images/museum/f2_plague_doctor.jpg"
    },
    {
      title: "下一站天堂樂園",
      zone: "素描",
      artist: "Hank",
      createdDate: "",
      collectionDate: "2026.12.31 館藏",
      src: "images/museum/f2_next_stop_paradise.jpg"
    },
    {
      title: "牢大我想你了",
      zone: "黑板畫",
      artist: "officer_allen",
      createdDate: "",
      collectionDate: "2026.12.27 館藏",
      src: "images/museum/f2_allen_1.jpg"
    },
    {
      title: "小小但丁",
      zone: "黑板畫",
      artist: "officer_allen",
      createdDate: "",
      collectionDate: "2026.12.27 館藏",
      src: "images/museum/f2_allen_2.jpg"
    },
    {
      title: "快掃",
      zone: "設計類",
      artist: "wujimjin",
      createdDate: "",
      collectionDate: "2026.12.27 館藏",
      src: "images/museum/f2_qr.jpg"
    },
    {
      title: "臺灣",
      zone: "設計類",
      artist: "wujimjin",
      createdDate: "",
      collectionDate: "2026.12.27 館藏",
      src: "images/museum/f2_taiwan.jpg"
    }
  ]
};

// 前田廳 三樓常設展：《寺坂美術館館史》
window.MUSEUM_SPECIAL_EXHIBITION = {
  kicker: "MAEDA HALL · 3F · PERMANENT EXHIBITION",
  title: "前田廳 三樓常設展｜寺坂美術館館史",
  badgeText: "常設展・4 篇紀實",
  subtitle: "從神宮寺町選址合營、古根漢螺旋結構構想，到公開徵畫與官方標誌落成——完整見證寺坂美術館的誕生歷程。",
  entries: [
    {
      date: "2026.12.25",
      step: "CHAPTER 01",
      heading: "館址申請與「寺坂」命名由來",
      body: "向府衙正式遞交用地申請，借用黃金町以南、前田以東一帶的神宮寺町土地興建館舍。由神宮寺町提供基地，坂本市前田事務處負責規劃興建，雙方協力合營——這正是「寺坂美術館」館名（「寺」取自神宮寺町、「坂」取自坂本市）的由來。",
      images: [
        {
          src: "images/museum/f3_history_site.jpg",
          caption: "館址選址區域圖：黃金町以南、前田以東之神宮寺町一帶",
          contain: true
        }
      ]
    },
    {
      date: "2026.12.26",
      step: "CHAPTER 02",
      heading: "前田廳建築規劃與古根漢靈感",
      body: "完成「前田廳」建築規劃與結構試作。設計構想參考美國紐約、由建築大師法蘭克・洛伊・萊特（Frank Lloyd Wright）設計的所羅門・R・古根漢美術館（The Solomon R. Guggenheim Museum）——外觀仿效其上寬下窄、宛如白色緞帶向上盤旋展開的倒置圓錐／倒鐘形結構，內部則透過挑高天窗與連續螺旋迴廊串聯各層展廳，讓光影與參觀動線自然流動。",
      images: [
        {
          src: "images/museum/f3_history_prototype.jpg",
          caption: "前田廳初期外觀結構試作模型（上寬下窄之倒置螺旋結構）"
        },
        {
          src: "images/museum/f3_history_guggenheim.jpg",
          caption: "設計參考建築：紐約所羅門・R・古根漢美術館外觀",
          credit: "Photo: Jean-Christophe BENOIST / Wikimedia Commons (CC BY 3.0)",
          creditUrl: "https://commons.wikimedia.org/wiki/File:NYC_-_Guggenheim_Museum.jpg"
        }
      ]
    },
    {
      date: "2026.12.27",
      step: "CHAPTER 03",
      heading: "對外公開徵畫與常設開展",
      body: "正式對外徵集原創作品，並依媒材策劃布展於前田廳一樓（攝影・手工展區）與二樓（繪圖展區）。特此誠摯感謝 wujimjin、officer_allen、Robert•Landrito 與 OMgIDiedw 慷慨奉獻精彩創作，讓展館得以充滿溫度與生命力。",
      thanks: ["wujimjin", "officer_allen", "Robert•Landrito", "OMgIDiedw"],
      jumpFloors: [
        { floor: 1, label: "前往前田廳 一樓常設展 →" },
        { floor: 2, label: "前往前田廳 二樓繪圖展 →" }
      ],
      images: []
    },
    {
      date: "2026.12.28",
      step: "CHAPTER 04",
      heading: "寺坂美術館官方標誌落成",
      body: "正式完成寺坂美術館官方識別標誌（Icon）。標誌以俐落幾何線條勾勒「寺坂」字樣，並融入前田事務處標誌性的青綠圓點元素，為美術館奠定簡約而鮮明的當代藝文形象。",
      images: [
        {
          src: "images/terasaka_logo.png",
          caption: "寺坂美術館（Terasaka Art Museum）官方識別標誌",
          isLogo: true
        }
      ]
    }
  ]
};

// =========================================================================
// 驛站（Prime Maeda Sakamoto）據點與樓層導覽
// =========================================================================
window.DELIVERY_HUBS = [
  {
    id: "PRIME_MAEDA_SAKAMOTO",
    name: "Prime Maeda Sakamoto",
    subtitle: "前田事務處直營驛站總部大樓",
    coords: "(-3939, 3700)",
    tpCommand: "/res tp Maeda",
    access: "鄰近 VR 坂本車站（坂本前田站）旁；使用傳送指令 /res tp Maeda 即可直達大樓 1F 服務台。",
    directoryImage: "images/prime_maeda_directory.jpg",
    floors: [
      { floor: "12F", label: "尚有空位", category: "vacant" },
      { floor: "11F", label: "岡浦縣、釜中天工坊", category: "delivery" },
      { floor: "10F", label: "尚有空位", category: "vacant" },
      { floor: "9F", label: "醉墨工坊", category: "delivery" },
      { floor: "8F", label: "榕安縣、收送貨處", category: "delivery" },
      { floor: "7F", label: "格魯卡縣收送貨處", category: "delivery" },
      { floor: "6F", label: "費雪縣收送貨處", category: "delivery" },
      { floor: "5F", label: "八鹿縣收送貨處", category: "delivery" },
      { floor: "4F", label: "新煌縣收送貨處", category: "delivery" },
      { floor: "3F", label: "斯和府收送貨處", category: "delivery" },
      {
        floor: "2F",
        label: "招商中",
        category: "vacant",
        floorPlan: {
          src: "images/floor_2f.svg?v=4",
          title: "Prime Maeda Sakamoto · 2F 平面圖",
          caption: "二樓商鋪招租樓層（5 席招商中）｜中央走廊走到底可連通空橋"
        }
      },
      {
        floor: "1F",
        label: "服務台、工作間、Kogane 黃金ノ詩",
        category: "lobby",
        floorPlan: {
          src: "images/floor_1f.svg?v=3",
          title: "Prime Maeda Sakamoto · 1F 平面圖",
          caption: "一樓入口大廳・前田事務處・Kogane、黃金之詩・銷售部"
        }
      }
    ]
  }
];
