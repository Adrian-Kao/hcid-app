export type SearchOrder = 'default' | 'near' | 'quiet' | 'rating'
export interface DiscoveryState {
  favorites: string[]
  chosenSport: string
  recentSearches: string[]
  searchOptions: { text: string; area: string; order: SearchOrder; available: boolean }
  venueSource: 'P1' | 'favorites' | 'venues'
  courseSource: 'P1' | 'P2' | 'P3'
}

export const discoveryInitial: DiscoveryState = {
  favorites: ['大安運動中心'],
  chosenSport: '羽球',
  recentSearches: [],
  searchOptions: { text: '', area: '', order: 'default', available: false },
  venueSource: 'P1',
  courseSource: 'P3',
}

export const sports = ['羽球', '桌球', '游泳', '瑜伽', '健身']
export const isCourtSport = (sport: string) => sport === '羽球' || sport === '桌球'
export const crowds = ['', '較空', '普通', '擁擠']
export const photos: Record<string, string> = {
  羽球: './assets/venue-court.jpg',
  桌球: './assets/venue-table.jpg',
  游泳: './assets/venue-pool.jpg',
  瑜伽: './assets/venue-studio.jpg',
  健身: './assets/venue-fitness.jpg',
}

export interface Venue {
  name: string
  area: string
  minutes: number
  crowd: number
  rating: number
  reviews: number
  courts: number
  walk: number
  station: string
  feature: string
  intro: string
}

// Prototype fixtures, including the four venue comparisons in P1.
function venue(
  area: string,
  minutes: number,
  crowd: number,
  rating: number,
  reviews: number,
  courts: number,
  walk: number,
  station: string,
  feature: string,
  intro: string,
): Venue {
  return {
    area,
    name: area + '運動中心',
    minutes,
    crowd,
    rating,
    reviews,
    courts,
    walk,
    station,
    feature,
    intro,
  }
}
export const venues = [
  venue('大安', 25, 2, 4.3, 126, 8, 10, '科技大樓', '游泳', '燈光充足、週間晚上較擠、櫃台很快'),
  venue('信義', 30, 1, 4.5, 85, 6, 8, '象山', '健身', '交通方便、間距寬、器材齊全'),
  venue('中正', 28, 2, 4.4, 102, 4, 6, '臺大醫院', '游泳', '環境明亮、更衣室乾淨、適合新手'),
  venue('文山', 12, 3, 4.2, 76, 6, 13, '萬芳醫院', '瑜伽', '社區友善、週末熱門、教學仔細'),
  venue('松山', 33, 1, 4.6, 165, 8, 5, '台北小巨蛋', '健身', '場地寬敞、器材多、櫃台親切'),
  venue('中山', 36, 2, 4.4, 110, 5, 8, '雙連', '瑜伽', '步行方便、空調穩定、更衣室乾淨'),
  venue('大同', 40, 2, 4.5, 68, 4, 9, '大橋頭', '健身', '地板止滑、尖峰較擠、租借方便'),
  venue('萬華', 42, 1, 4.3, 98, 6, 12, '西門', '游泳', '動線清楚、淋浴間多、光線均勻'),
  venue('南港', 45, 1, 4.7, 133, 8, 7, '南港展覽館', '瑜伽', '器材新穎、教練專業、停車方便'),
  venue('內湖', 47, 2, 4.6, 112, 6, 9, '港墘', '游泳', '窗景明亮、親子友善、租借方便'),
  venue('士林', 52, 3, 4.4, 105, 8, 7, '士林', '健身', '中午較空、服務親切、空調涼爽'),
  venue('北投', 58, 1, 4.5, 73, 5, 6, '唭哩岸', '瑜伽', '空氣流通、場地好找、室內明亮'),
]

export function findVenue(name: string) {
  return venues.find((v) => v.name === name) ?? venues[0]
}

const comments = [
  '下班後來打球，入口和報到區都很好找。進場前先把 QR Code 準備好，幾秒鐘就能報到。',
  '今天是第一次跟朋友來，現場能租球拍很方便。記得帶自己的室內鞋！',
  '場地的線很清楚，地板的抓地感也不錯。打完可以直接沖澡再回家。',
  '晚上熱門時段人比較多，建議提前十分鐘入場，換好衣服再開始熱身。',
  '平日早上來只遇到兩組人，想跟朋友練球又怕打擾別人，推薦早場。',
  '櫃台說明很清楚，教練也很有耐心，帶第一次運動的家人來很安心。',
  '傍晚場地轉換時，等了一下才輪到我們。希望之後能加強清場提醒。',
  '置物櫃放得下一整個運動包，不用一直把東西帶在身邊。',
]
export function reviewsFor(venue: Venue) {
  const shift = venues.indexOf(venue)
  return comments.map((_, i) => ({
    name: ['小方', '宥辰', '語晴', '哲維', '小圓', '佩珊', '宇翔', '小安'][(i + shift) % 8],
    stars: [5, 4, 5, 4, 5, 5, 3, 4][(i + shift) % 8],
    comment: comments[(i + shift) % 8],
    date: '12/' + (13 - i),
  }))
}
