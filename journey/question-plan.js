import {comfortOptions,uncertaintyOptions,historyOptions,modeOptions,referralOptions,budgetOptions,cities} from './content.js';
const choice=(key,title,options,icons,multi=false,extra={})=>({key,title,options,icons,multi,...extra});
const stage=(id,label,title,note,art,question,when)=>({id,label,title,note,caption:note,art,question,when});
// therapybridge/doctors: the same journey for doctors preparing for TUS and residents
// (<html data-variant="doctors">). Stage ids reuse the main site's scenes (wall, bookcase,
// balloons, café); "period" falls back to the default landing.
const variant=()=>globalThis.document?.documentElement.dataset.variant||'main';
const help='Birden fazla seçeneği seçebilirsin.', detail=key=>({key,title:'Birkaç cümleyle detaylandırabilir misin?'});
function doctorsPlan(){
 return [
 stage('period','DÖNEMİN','Önce, şu an<br><em>neredesin?</em>','Bulunduğun dönem, yol haritanı şekillendirir.','story',choice('period','Şu an hangi dönemdesin?',['TUS\'a hazırlanıyorum','Asistanlığın ilk yıllarındayım','Asistanlığın son yıllarındayım'],['book-blue','path','map'])),
 stage('today','BİR BAŞLANGIÇ','Bugün seni en çok<br><em>ne yoruyor?</em>','Sana yakın gelen konuları seçebilirsin.','story',choice('reason','Bugün destek almak isteseydin, hangi konuda destek almak isterdin?',['Sınav kaygısı ve belirsizlik','Tükenmişlik ve nöbet yorgunluğu','Hiyerarşi ve çalışma ortamı','Kariyer ve uzmanlık kararları','Kendime ve yakınlarıma zaman ayıramamak','Başka bir konu'],['geo-circle','geo-triangle','geo-square','geo-diamond','geo-hexagon','geo-arch'],true,{help,followUp:detail('reasonDetail')})),
 stage('knowing','BİLMEK İSTEDİKLERİN','Başlamadan önce<br><em>neyi bilmek isterdin?</em>','Merak ettiklerini birlikte konuşabiliriz.','story',choice('knowing','Terapiye başlayacak olsaydın, başlamadan önce neyi bilmek isterdin?',['Nöbet ve çalışma temposuna uygun bir düzen kurulup kurulamayacağını','Terapinin gerçekten bana iyi gelip gelmeyeceğini','Terapistimle uyum sağlayıp sağlayamayacağımı','Bütçemin terapi için uygun olup olmadığını','Terapinin ne kadar süreceğini','Başka bir şey'],['book-mustard','book-blue','book-rose','book-green','book-navy','book-cream'],true,{help,followUp:detail('knowingDetail')})),
 stage('barriers','ZORLUKLAR','Seni en çok<br><em>ne zorlardı?</em>','Yardım eden taraf olmak, yardım istemeyi zorlaştırabilir.','story',choice('barriers','Terapiye başlayacak olsaydın, seni en çok ne zorlardı?',['Nöbet ve çalışma saatleri yüzünden düzenli zaman ayıramamak','Ders çalışmaktan kendime vakit kalmaması','Yardım eden taraf olmaya alışkın olmak','Bunu kendi başıma çözmem gerektiğini düşünmek','Ne yaşadığımı ve ne yapılacağını zaten bildiğimi düşünmek','Başka bir şey'],['balloon-sky','balloon-rose','balloon-mustard','balloon-lavender','balloon-sage','balloon-peach'],true,{help,followUp:detail('barriersDetail')})),
 stage('referral','TERAPİST BİLGİLERİ','Yol haritanla<br><em>birlikte.</em>','Esnek saatler ve çevrim içi seçenekler de var.','story',choice('referral','Yol haritanla birlikte, esnek saatlerde ya da çevrim içi çalışan terapistlerin bilgilerini de iletelim mi?',['Evet','Hayır, sadece yol haritamı almak istiyorum'],['people','map']))
 ];
}
export function questionPlan(answers){
 if(variant()==='doctors')return doctorsPlan();
 const has=(key,n)=>answers.get(key)?.includes(n);
 const referral=()=>has('referral',0);
 return [
 stage('today','BİR BAŞLANGIÇ','Önce, olduğun<br><em>yerden başlayalım.</em>','Sana yakın gelen konuları seçebilirsin.','story',choice('reason','Bugün destek almak isteseydin, hangi konuda destek almak isterdin?',['Kaygı ve zihinsel yoğunluk','İlişkiler ve sınırlar','Kendimle kurduğum ilişki','İş, okul ve gelecek','Bir kayıp veya değişim','Başka bir konu'],['cloud','people','heart','path','leaf','pen'],true,{help:'Birden fazla seçeneği seçebilirsin.',followUp:{key:'reasonDetail',title:'Birkaç cümleyle detaylandırabilir misin?'}})),
 stage('knowing','BİLMEK İSTEDİKLERİN','Bugün terapiye başlamadan önce<br><em>neyi bilmek isterdin?</em>','Merak ettiklerini birlikte konuşabiliriz.','story',choice('knowing','Terapiye başlayacak olsaydın, başlamadan önce neyi bilmek isterdin?',['Gerçekten bana iyi gelip gelmeyeceğini','Bütçemin terapi için uygun olup olmadığını','Terapistimle uyum sağlayıp sağlayamayacağımı','Gerçekten terapiye ihtiyacım olup olmadığını','Terapinin ne kadar süreceğini','Başka bir şey'],['book-mustard','book-blue','book-rose','book-green','book-navy','book-cream'],true,{help:'Birden fazla seçeneği seçebilirsin.',followUp:{key:'knowingDetail',title:'Birkaç cümleyle detaylandırabilir misin?'}})),
 stage('barriers','ZORLUKLAR','Seni en çok<br><em>ne zorlardı?</em>','Zorlukları birlikte aşabiliriz.','story',choice('barriers','Terapiye başlayacak olsaydın, seni en çok ne zorlardı?',['Nereden ve nasıl anlatmaya başlayacağımı bilememek','Yargılanmaktan ya da anlaşılmamaktan çekinmek','Düzenli olarak zaman ayırmakta zorlanmak','Çevremin terapiye başladığımı öğrenmesi','İlaç kullanmak zorunda kalacağımı düşünmek','Başka bir şey'],['balloon-sky','balloon-rose','balloon-mustard','balloon-lavender','balloon-sage','balloon-peach'],true,{help:'Birden fazla seçeneği seçebilirsin.',followUp:{key:'barriersDetail',title:'Birkaç cümleyle detaylandırabilir misin?'}})),
 stage('referral','TERAPİST BİLGİLERİ','Yol haritanla<br><em>birlikte.</em>','Bazen nereden başlayacağını bilmek de iyi gelir.','story',choice('referral','Yol haritanla birlikte başvurabileceğin terapist bilgilerini de iletmemizi ister misin?',['Evet','Hayır, sadece yol haritamı almak istiyorum'],['people','map'],false,{help:'Not: Zor bir dönemde kime başvurabileceğini bilmek, ilk adımı çok daha kolay hâle getirebilir.'}))
 ];
}
// geometric symbols (therapybridge/doctors, stop 2): ink outline over a pastel wash nudged off it, like crayon
const geo={circle:'M20 6a14 14 0 1 1 0 28 14 14 0 1 1 0-28Z',triangle:'M20 5 35 33H5Z',square:'M7 7h26v26H7Z',
 diamond:'M20 4 36 20 20 36 4 20Z',hexagon:'M20 4 34 12v16l-14 8-14-8V12Z',arch:'M6 33V20a14 14 0 0 1 28 0v13Z'};
export const iconPaths={balloon:'M20 3c7 0 11 5 11 12 0 7-5 12-11 13-6-1-11-6-11-13 0-7 4-12 11-12ZM18 28l2 3 2-3M20 31c-2 2 2 4 0 6',pill:'M14 26 26 14a6 6 0 0 1 8 8L22 34a6 6 0 0 1-8-8ZM20 20l8 8',book:'M11 5h17a2 2 0 0 1 2 2v25H13a3 3 0 0 0-3 3V8a3 3 0 0 1 1-3ZM10 35a3 3 0 0 0 3 3h17v-6M15 12h10M15 16h7',cloud:'M5 27a7 7 0 0 1 1-14 10 10 0 0 1 19-2 8 8 0 1 1 4 16H5M10 32v3m9-3v3m9-3v3',people:'M15 17a6 6 0 1 0 0-12 6 6 0 0 0 0 12Zm12 1a5 5 0 1 0 0-10M4 34v-5a11 11 0 0 1 22 0v5m4 0v-6a9 9 0 0 0-5-8',heart:'M20 33 6 19C-3 8 12-2 20 9 28-2 43 8 34 19Z',path:'M7 34c25-2-12-16 11-19S34 5 27 4m-5 0h7v7',leaf:'M7 34Q0 7 33 5q2 29-26 29ZM8 32 28 11m-11 11 1-9m-1 9 10 0',pen:'m7 27 1 8 8-2L34 11l-8-6Zm4-3 8 7M24 8l8 6',sun:'M20 29a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM20 2v4m0 28v4M2 20h4m28 0h4M7 7l3 3m20 20 3 3M7 33l3-3M30 10l3-3',clock:'M20 36a16 16 0 1 0 0-32 16 16 0 0 0 0 32Zm0-25v10l8 4',chat:'M5 7h30v22H18L9 36v-7H5ZM12 15h16m-16 7h10',eye:'M3 20Q20-2 37 20 20 42 3 20ZM20 26a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z',compass:'M20 37a17 17 0 1 0 0-34 17 17 0 0 0 0 34ZM13 27l5-14 10-1-5 14Z',flag:'M8 37V4q8-5 16 0t12 0v18q-6 5-12 0t-16 0',calendar:'M5 9h30v27H5ZM5 17h30M12 4v10m16-10v10M12 24h4m8 0h4m-16 6h4',screen:'M3 5h34v25H3Zm17 25v7m-8 0h16M17 13l9 5-9 5Z',chairs:'M7 24V11q7-8 14 0v13M4 23h20v7H4Zm3 7v7m14-7v7M27 20V9q4-6 10 0v13m-9 1h10v7H28m7 0v7',lock:'M9 18h22v19H9Zm4 0V10a7 7 0 0 1 14 0v8M20 25v5',map:'M3 9 14 4l12 5 11-5v28l-11 5-12-5-11 5Zm11-5v28M26 9v28',coins:'M7 15c0-7 26-7 26 0s-26 7-26 0Zm0 0v8c0 7 26 7 26 0v-8M7 23v8c0 7 26 7 26 0v-8',place:'M20 37S6 23 6 15a14 14 0 0 1 28 0c0 8-14 22-14 22ZM20 21a6 6 0 1 0 0-12 6 6 0 0 0 0 12Z'};
// A small wash beneath the ink keeps the symbols legible at pill size.
export const iconWashes = {
  balloonShape: 'M20 3c7 0 11 5 11 12 0 7-5 12-11 13-6-1-11-6-11-13 0-7 4-12 11-12Z',   // the balloon body, for the landing scene
  // stop 3: one balloon per answer, the same colours as the balloons on the landing (option-symbols.js)
  'balloon-sky': ['#46677a','#9fc0d6','M20 3c7 0 11 5 11 12 0 7-5 12-11 13-6-1-11-6-11-13 0-7 4-12 11-12Z'],
  'balloon-rose': ['#9c4f3a','#e59a86','M20 3c7 0 11 5 11 12 0 7-5 12-11 13-6-1-11-6-11-13 0-7 4-12 11-12Z'],
  'balloon-mustard': ['#8f6424','#ecc56c','M20 3c7 0 11 5 11 12 0 7-5 12-11 13-6-1-11-6-11-13 0-7 4-12 11-12Z'],
  'balloon-lavender': ['#5f4f7a','#c2b2dc','M20 3c7 0 11 5 11 12 0 7-5 12-11 13-6-1-11-6-11-13 0-7 4-12 11-12Z'],
  'balloon-sage': ['#56693f','#a9bd8c','M20 3c7 0 11 5 11 12 0 7-5 12-11 13-6-1-11-6-11-13 0-7 4-12 11-12Z'],
  'balloon-peach': ['#94603d','#f4c39b','M20 3c7 0 11 5 11 12 0 7-5 12-11 13-6-1-11-6-11-13 0-7 4-12 11-12Z'],
  pill: ['#8a5a6a','#e9c3cd','M20 20 26 14a6 6 0 0 1 8 8l-6 6Z'],
  // one book per answer on landing 2, in the colour of its book on the shelf (option-symbols.js)
  'book-mustard': ['#8f6424','#e9c06a','M11 5h17a2 2 0 0 1 2 2v25H13a3 3 0 0 0-3 3V8a3 3 0 0 1 1-3Z'],
  'book-blue': ['#46677a','#9fb6c4','M11 5h17a2 2 0 0 1 2 2v25H13a3 3 0 0 0-3 3V8a3 3 0 0 1 1-3Z'],
  'book-rose': ['#9c4f3a','#e1957a','M11 5h17a2 2 0 0 1 2 2v25H13a3 3 0 0 0-3 3V8a3 3 0 0 1 1-3Z'],
  'book-green': ['#5d6e46','#a9b58c','M11 5h17a2 2 0 0 1 2 2v25H13a3 3 0 0 0-3 3V8a3 3 0 0 1 1-3Z'],
  'book-cream': ['#8a6d4c','#efdcbc','M11 5h17a2 2 0 0 1 2 2v25H13a3 3 0 0 0-3 3V8a3 3 0 0 1 1-3Z'],
  'book-navy': ['#2b4251','#6f8a99','M11 5h17a2 2 0 0 1 2 2v25H13a3 3 0 0 0-3 3V8a3 3 0 0 1 1-3Z'],   // the dark slate book, bottom shelf right
  cloud: ['#466d84','#bfd9e3','M4 23Q0 15 10 14Q13 1 24 7L26 13Q38 12 37 23Q36 29 28 28H10Z'],
  people: ['#8a5d45','#edc2a1','M8 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0M2 33q-1-14 13-14t13 14Z'],
  heart: ['#a44f60','#f2c1c5','M20 32 7 20C-2 10 10 1 20 11 30 1 42 10 33 20Z'],
  path: ['#426d66','#b4d7ca','M3 35q26-10 11-18 0-6 17-10-4 8-10 11 13 13-13 19Z'],
  leaf: ['#57744d','#c3d8ae','M7 34Q0 7 33 5q2 29-26 29Z'],
  pen: ['#976c34','#efd197','m7 26 2 8 8-2L34 11l-8-6Z'],
  sun: ['#9a6728','#f2d894','M10 20a10 10 0 1 0 20 0a10 10 0 1 0-20 0'],
  clock: ['#686089','#d7cbe8','M4 19a16 16 0 1 0 32 0a16 16 0 1 0-32 0'],
  chat: ['#527581','#c1dce1','M4 7h31v22H18l-9 7v-7H4Z'],
  eye: ['#5d6b86','#c5d3e7','M3 20Q20-2 37 20 20 42 3 20Z'],
  compass: ['#7a5e85','#dfc9e2','M13 27l5-14 10-1-5 14Z'],
  flag: ['#a2544a','#f0bdab','M8 4q8-5 16 0t12 0v18q-6 5-12 0t-16 0Z'],
  calendar: ['#926050','#e8c3b3','M5 9h30v9H5Z'],
  screen: ['#426d7a','#bddbe0','M4 6h32v23H4Z'],
  chairs: ['#627654','#c9d9b2','M7 24V11q7-8 14 0v13ZM27 20V9q4-6 10 0v13Z'],
  lock: ['#746084','#dccce4','M9 18h22v19H9Z'],
  map: ['#4f7763','#c1d9bc','M14 4l12 5v28l-12-5ZM3 9l11-5v28L3 37Z'],
  coins: ['#89632e','#ead298','M7 15c0-7 26-7 26 0v16c0 7-26 7-26 0Z'],
  place: ['#96605f','#ecc4c2','M20 37S6 23 6 15a14 14 0 0 1 28 0c0 8-14 22-14 22Z']
};

// ink, wash (the site's chip palette)
const geoColors={circle:['#466d84','#bfd9e3'],triangle:['#57744d','#c3d8ae'],square:['#96605f','#ecc4c2'],
 diamond:['#89632e','#ead298'],hexagon:['#746084','#dccce4'],arch:['#426d66','#b4d7ca']};
// the same shapes nudged 2 down and 2 right, filled as the wash
const geoWash={circle:'M22 8a14 14 0 1 1 0 28 14 14 0 1 1 0-28Z',triangle:'M22 7 37 35H7Z',square:'M9 9h26v26H9Z',
 diamond:'M22 6 38 22 22 38 6 22Z',hexagon:'M22 6 36 14v16l-14 8-14-8V14Z',arch:'M8 35V22a14 14 0 0 1 28 0v13Z'};
for(const [k,d] of Object.entries(geo)){iconPaths[`geo-${k}`]=d;iconWashes[`geo-${k}`]=[...geoColors[k],geoWash[k]];}
export function icon(name, colored = false) {
  const line = `<path d="${iconPaths[name] || iconPaths[name.split('-')[0]] || iconPaths.leaf}"/>`;
  if (!colored) return `<svg viewBox="0 0 40 40" aria-hidden="true">${line}</svg>`;
  const [ink, wash, shape] = iconWashes[name] || iconWashes.leaf;
  return `<svg class="tinted-icon" style="--icon-ink:${ink};--icon-wash:${wash}" viewBox="0 0 40 40" aria-hidden="true"><path class="icon-wash" d="${shape}"/>${line}</svg>`;
}
