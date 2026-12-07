'use strict';

(() => {
 const categories = {
  overview:['Overview','Ringkasan'], daily:['Daily Reports','Laporan Harian'],
  equity:['Equity','Saham'], sector:['Sector','Sektor'], economy:['Economy','Ekonomi'],
  fixed:['Fixed Income','Pendapatan Tetap'],
  strategy:['Strategy','Strategi'], recommendations:['Recommendations','Rekomendasi'],
  personal:['My Research','Riset Saya'],
 };
 const sectors = {
  financial:['Financials','Keuangan'], consumer:['Consumer','Konsumen'],
  energy:['Energy','Energi'], materials:['Basic Materials','Bahan Baku'],
  telecom:['Telecommunications','Telekomunikasi'], industrial:['Industrials','Perindustrian'],
 };
 const companies = {
  BBCA:['Bank Central Asia','financial'], BMRI:['Bank Mandiri','financial'],
  BBRI:['Bank Rakyat Indonesia','financial'], TLKM:['Telkom Indonesia','telecom'],
  ASII:['Astra International','industrial'], ICBP:['Indofood CBP','consumer'],
  INDF:['Indofood Sukses Makmur','consumer'], ADRO:['Alamtri Resources Indonesia','energy'],
  ANTM:['Aneka Tambang','materials'], UNTR:['United Tractors','industrial'],
 };
 const publications = ['Embun Pagi','Indonesia Daily Focus','Fixed Income Daily Update'];
 const analysts = [
  {id:'maya',name:'Maya Pranoto'},
  {id:'raka',name:'Raka Wibowo'},
  {id:'nadia',name:'Nadia Santoso'},
  {id:'dimas',name:'Dimas Hartono'},
  {id:'sinta',name:'Sinta Adiwijaya'},
 ];

 // Each report keeps its publication language, including the summary and highlights.
 const entries = [
  ['outlook','strategy','raka','2026-12-03','en','financial','BBCA BMRI TLKM ICBP','Indonesia 2027 Outlook: Earnings Take the Lead',
   'A more selective market puts earnings delivery, funding discipline and durable cash flows at the center of the 2027 investment case.',
   ['We favor well-funded franchises while keeping a defensive allocation to consumer staples.','A stable rupiah and improving market breadth would support a broader rotation.','A renewed rise in input and funding costs would delay the earnings recovery.'],'earnings rotation asset allocation model portfolio',null,'earnings'],
  ['morning-1204','daily','raka','2026-12-04','id','financial','BBCA BMRI','Embun Pagi — 4 Desember 2026',
   'Perhatian tertuju pada saham bank besar setelah kenaikan yang terkonsentrasi dalam skenario pasar pagi ini.',
   ['Pantau keluasan pasar sebelum menambah eksposur siklikal.','Likuiditas bank besar menjadi tolok ukur minat domestik.'],'IHSG pembukaan bank arus dana',0],
  ['focus-1204','daily','nadia','2026-12-04','en','consumer','ASII ICBP','Indonesia Daily Focus — 4 December 2026',
   'Domestic demand and year-end channel inventory shape the morning equity discussion.',
   ['Staples demand remains steadier than discretionary volumes in the base case.','Watch dealer inventory and promotional intensity in the next print.'],'daily briefing consumption dealer inventory',1],
  ['bonds-1204','daily','dimas','2026-12-04','id',null,'','Fixed Income Daily Update — 4 Desember 2026',
   'Perdagangan SUN dalam simulasi terkonsentrasi di tenor menengah menjelang lelang obligasi pemerintah.',
   ['Tenor lima tahun memberi kombinasi carry dan risiko durasi yang seimbang.','Pergerakan rupiah dapat memengaruhi minat beli investor asing.'],'SUN obligasi rupiah lelang duration carry',2,'curve'],
  ['morning-1203','daily','raka','2026-12-03','id','energy','ADRO ANTM','Embun Pagi — 3 Desember 2026',
   'Saham komoditas menunjukkan arah yang beragam ketika volume transaksi mendekati rata-rata mingguan.',
   ['Perhatikan respons ANTM di sekitar area resistansi.','Arus dana sektor energi masih selektif.'],'komoditas perdagangan resistansi',0],
  ['focus-1203','daily','nadia','2026-12-03','en','industrial','ASII UNTR','Indonesia Daily Focus — 3 December 2026',
   'Industrial names are assessed against equipment deliveries and a normalizing replacement cycle.',
   ['High-margin parts and service revenue support the base case.','Financing terms remain important for new equipment demand.'],'machinery industrial daily update',1],
  ['bonds-1203','daily','dimas','2026-12-03','en',null,'','Fixed Income Daily Update — 3 December 2026',
   'The sample sovereign curve flattens as long-tenor yields ease more than the front end.',
   ['Compare carry-adjusted returns across benchmarks after the move.','Maintain room to add duration after the auction.'],'government bonds curve sovereign liquidity',2],
  ['morning-1127','daily','raka','2026-11-27','id','telecom','TLKM','Embun Pagi — 27 November 2026',
   'Sektor telekomunikasi masuk radar ketika aktivitas perdagangan meningkat dalam skenario akhir pekan.',
   ['Arus dana di TLKM perlu dibandingkan dengan tren industri.','Volume penutupan menjadi sinyal konfirmasi.'],'telekomunikasi arsip penutupan',0],
  ['focus-1126','daily','maya','2026-11-26','en','financial','BBRI BMRI','Indonesia Daily Focus — 26 November 2026',
   'Loan mix and deposit competition frame this archival banking briefing.',
   ['Monitor the gap between loan growth and deposit growth.','Higher funding costs could temper near-term margin improvement.'],'banks loan growth deposits archive',1],
  ['bonds-1125','daily','dimas','2026-11-25','id',null,'','Fixed Income Daily Update — 25 November 2026',
   'Permintaan tenor pendek meningkat menjelang publikasi data inflasi dalam skenario arsip.',
   ['Tenor pendek dapat membatasi volatilitas harga.','Penawaran lelang dan antisipasi inflasi tetap menjadi fokus.'],'arsip SBN inflasi tenor pendek',2],
  ['bbca','equity','maya','2026-12-02','en','financial','BBCA','BBCA: Funding Strength Supports Premium Valuation',
   'Low-cost deposits and consistent asset quality support a valuation premium in the illustrative earnings model.',
   ['Deposit franchise strength limits funding-cost sensitivity.','Higher-than-expected operating expenses remain the principal near-term risk.'],'bank earnings valuation CASA deposits NIM',null,'earnings'],
  ['bmri','equity','maya','2026-12-01','id','financial','BMRI','BMRI: Kredit Korporasi Menopang Prospek Laba',
   'Pertumbuhan kredit korporasi dan biaya dana yang terkendali mendukung pemulihan margin pada skenario dasar.',
   ['Aplikasi transaksi turut menopang pertumbuhan dana murah.','Kenaikan biaya kredit menjadi risiko utama untuk target laba.'],'bank kredit CASA margin valuasi'],
  ['bbri','equity','maya','2026-11-30','en','financial','BBRI','BBRI: Credit Costs Remain the Key Swing Factor',
   'Recovering micro-loan origination is balanced against provisioning needs and a slower improvement in collection performance.',
   ['Track early arrears before assuming a fall in credit costs.','A smaller cost-of-risk improvement limits the valuation re-rating.'],'micro lending NPL earnings bank'],
  ['tlkm','equity','sinta','2026-12-02','id','telecom','TLKM','TLKM: Disiplin Belanja Modal Jadi Katalis',
   'Efisiensi jaringan dan pertumbuhan data diperkirakan memperkuat arus kas bebas dalam skenario ilustratif.',
   ['Perubahan ARPU mengukur kualitas pertumbuhan pelanggan.','Belanja modal lebih tinggi dapat menunda pemulihan arus kas.'],'telekomunikasi ARPU capex dividen valuasi'],
  ['asii','equity','nadia','2026-12-01','en','industrial','ASII','ASII: Auto Demand Improves, Margins Stay Mixed',
   'Vehicle volumes improve modestly, while a mixed financing backdrop limits the pace of margin recovery.',
   ['Aftersales economics help stabilize the operating mix.','Dealer inventory and new-model incentives remain useful leading indicators.'],'autos sales growth earnings industrials'],
  ['icbp','equity','nadia','2026-11-30','id','consumer','ICBP','ICBP: Bauran Produk Menopang Margin',
   'Perbaikan bauran produk dan distribusi menopang margin, sementara biaya bahan baku tetap sensitif terhadap rupiah.',
   ['Produk bernilai tambah membantu mempertahankan harga jual.','Pelemahan kurs dapat menekan biaya impor.'],'konsumsi produk margin laba kurs'],
  ['indf','equity','nadia','2026-11-26','en','consumer','INDF','INDF: Input Costs Cap Near-Term Upside',
   'An uneven crop and higher input prices reduce the scope for faster earnings growth in this illustrative case.',
   ['Look for a recovery in upstream utilization.','A lower consolidated margin limits upside despite a diversified operating base.'],'staples food input cost earnings'],
  ['adro','equity','sinta','2026-11-27','id','energy','ADRO','ADRO: Menilai Kembali Risiko Transisi',
   'Perubahan bauran proyek dan arus kas menggeser fokus valuasi dari volume komoditas ke pengembalian modal.',
   ['Belanja proyek menjadi faktor utama sensitivitas nilai wajar.','Pantau jadwal investasi dan kebutuhan pendanaan.'],'energi komoditas capex arus kas'],
  ['antm','equity','sinta','2026-11-26','en','materials','ANTM','ANTM: Downstream Optionality, With Execution Risk',
   'Downstream expansion offers long-run optionality, with near-term returns sensitive to pricing and utilization.',
   ['Project ramp-up assumptions drive a wide valuation range.','Gold distribution provides a separate source of revenue sensitivity.'],'nickel gold mining project valuation'],
  ['untr','equity','nadia','2026-11-25','id','industrial','UNTR','UNTR: Pendapatan Suku Cadang Menahan Siklus',
   'Kontribusi suku cadang meredam dampak pelemahan penjualan alat berat pada proyeksi laba ilustratif.',
   ['Kenaikan utilisasi dapat mengangkat permintaan layanan.','Permintaan alat baru masih bergantung pada kontrak pertambangan.'],'alat berat suku cadang jasa tambang'],
  ['banks','sector','maya','2026-12-03','en','financial','BBCA BMRI BBRI','Indonesia Banks: Deposit Competition Sets the Pace',
   'Funding mix is the principal differentiator across large banks as credit grows faster than deposits in the sample scenario.',
   ['Banks with high transactional deposit balances are less exposed.','Credit quality depends on loan mix as growth normalizes.'],'industry banking NIM net interest margin CASA'],
  ['consumer','sector','nadia','2026-12-01','id','consumer','ICBP INDF','Konsumsi Rumah Tangga dan Bauran Produk',
   'Daya beli yang tidak merata mendorong produsen menjaga ukuran kemasan, harga, dan distribusi.',
   ['Produsen dengan jaringan luas dapat menjaga volume.','Biaya distribusi dan bahan baku memengaruhi margin sektor.'],'FMCG konsumsi inflasi sektor'],
  ['network','sector','sinta','2026-11-28','en','telecom','TLKM','Telecom: Better Monetization Over Faster Capacity',
   'The sector case depends on data monetization and operating efficiency across mobile and fixed networks.',
   ['Utilization matters more than raw installed capacity.','A measured capex cycle improves free cash-flow visibility.'],'industry telecom broadband capacity ARPU'],
  ['inflation','economy','dimas','2026-12-02','id',null,'','Inflasi November: Volatilitas Pangan Tetap Dominan',
   'Dalam skenario ini, gejolak harga pangan meningkat sementara inflasi inti bergerak lebih stabil.',
   ['Distribusi pangan menjadi sumber risiko bulanan terbesar.','Pantau jasa dan harga yang diatur untuk memisahkan tekanan musiman.'],'CPI inflasi BI BPS macro kalender',null,'inflation'],
  ['gdp','economy','dimas','2026-11-27','en',null,'','GDP Monitor: Domestic Demand Carries the Cycle',
   'Household spending and infrastructure execution support the model, while export sensitivity keeps the range of outcomes wide.',
   ['Domestic demand is the main contributor to the base case.','Private investment could lag if credit conditions tighten.'],'PDB GDP macro growth investment household'],
  ['policy','economy','dimas','2026-11-25','en',null,'','Bank Indonesia: A Patient Path for Policy Rates',
   'The policy scenario balances manageable inflation against the need to preserve rupiah stability.',
   ['Watch the trade-off between currency stability and domestic easing.','Short-end yields may move before the policy rate does.'],'macro BI rate rupiah monetary policy'],
  ['curve','fixed','dimas','2026-12-02','en',null,'','Indonesian Sovereign Curve: Carry in the Belly',
   'Intermediate-dated benchmarks offer a balanced carry profile in the sample sovereign curve.',
   ['Five- and ten-year bonds provide contrasting carry and duration exposures.','A sharper sell-off at the long end could improve entry points.'],'yield curve government SUN SBN bonds duration carry',null,'curve'],
  ['auction','fixed','dimas','2026-11-28','id',null,'','Strategi Lelang SUN: Fokus pada Tenor Menengah',
   'Penempatan ilustratif mempertimbangkan besaran kupon, likuiditas seri acuan, dan ruang penyesuaian durasi.',
   ['Kejar imbal hasil hanya bila sejalan dengan batas risiko durasi.','Minat lelang yang kuat tidak selalu berlanjut di pasar sekunder.'],'lelang SUN obligasi yield kupon durasi'],
  ['credit','fixed','dimas','2026-11-25','en',null,'','Corporate Credit: Don’t Chase Tight Spreads',
   'The model favors liquidity and balance-sheet resilience over incremental yield from longer credit exposure.',
   ['Issuer concentration is a larger risk when spreads are tight.','Contrast refinancing calendars with the timing of interest-rate changes.'],'corporate bond spreads credit rating yield'],
  ['balance','strategy','raka','2026-12-01','id','consumer','ICBP BBCA TLKM','Portofolio Model: Menjaga Keseimbangan',
   'Portofolio simulasi menyeimbangkan saham berkualitas, sektor defensif, dan obligasi untuk beberapa skenario pasar.',
   ['Alokasi defensif membantu mengelola risiko pendapatan.','Penyesuaian dilakukan saat asumsi pertumbuhan atau inflasi berubah.'],'strategi alokasi portfolio asset allocation'],
  ['cashflow','strategy','sinta','2026-11-27','en','industrial','ASII UNTR TLKM','Investment Theme: A Premium for Free Cash Flow',
   'A higher cost of capital rewards businesses with controlled capital expenditure and more predictable cash generation.',
   ['Measure cash generation across the cycle before comparing valuations.','An improvement in working capital can amplify operating gains.'],'investment theme free cash flow capex'],
 ];
 const reportDetails = {
  bbca:{forecast:{years:['FY26E','FY27E'],metrics:[
   ['P/BV','4.1x','3.7x'],['ROE','21.4%','22.1%'],['CASA Ratio','81.2%','81.8%'],['Net Interest Margin','5.7%','5.8%'],
  ]}},
  curve:{topic:'rates',tenor:['5Y and 10Y','5 dan 10 tahun']},
  auction:{topic:'auctions',tenor:['Intermediate','Menengah']},
  credit:{topic:'credit'},
  outlook:{topic:'outlook',horizon:'2027'},
  balance:{topic:'model'},
  cashflow:{topic:'theme'},
 };
 const publicationArtwork = ['daily-morning','daily-focus','daily-fixed'];
 const reportArtwork = {
  bbca:'equity-bbca',auction:'fixed-auction',
  banks:'sector-banking',consumer:'sector-consumer',network:'sector-telecom',
  outlook:'strategy-outlook',balance:'strategy-portfolio',cashflow:'strategy-cashflow',
 };
 const reports = entries.map(([id,category,analyst,date,language,sector,tickers,title,summary,highlights,keywords,series,chart]) => ({
  id,category,analyst,date,language,sector,tickers:tickers ? tickers.split(' ') : [],title,summary,highlights,keywords,series,chart,
  artwork:publicationArtwork[series]??reportArtwork[id],
  pdf:'/assets/research/'+id+'.pdf',...reportDetails[id],
 }));
 const byReport = new Map(reports.map(report => [report.id,report]));
 const recommendations = [
  ['BBCA','bbca','Buy',8750,9900,'Buy',9600,'2026-10-09'],
  ['BMRI','bmri','Buy',4890,5700,'Hold',5000,'2026-10-19'],
  ['BBRI','bbri','Hold',4010,4150,'Buy',4600,'2026-10-12'],
  ['TLKM','tlkm','Buy',3240,3750,'Buy',3600,'2026-10-15'],
  ['ASII','asii','Hold',5600,5750,'Hold',5700,'2026-10-21'],
  ['ICBP','icbp','Buy',8950,10500,'Hold',9300,'2026-10-16'],
  ['INDF','indf','Sell',7925,7300,'Hold',7950,'2026-10-15'],
  ['ADRO','adro','Hold',1825,1850,'Buy',2150,'2026-10-23'],
  ['ANTM','antm','Buy',3120,3600,'Buy',3450,'2026-10-22'],
  ['UNTR','untr','Sell',27100,25400,'Hold',27500,'2026-10-14'],
 ].map(([ticker,reportId,rating,price,target,previousRating,previousTarget,previousDate]) => ({
  ticker,reportId,rating,price,target,history:[{rating:previousRating,target:previousTarget,date:previousDate}],
  upside:(target / price - 1) * 100,...Object.fromEntries(['date','analyst','sector'].map(key => [key,byReport.get(reportId)[key]])),
 }));
 const chartData = {
  earnings:{title:['Illustrative earnings growth','Pertumbuhan laba ilustratif'],unit:'%',points:[['2024',5.8],['2025',7.4],['2026E',8.6],['2027E',10.2]]},
  curve:{title:['Illustrative SUN yield curve','Kurva imbal hasil SUN ilustratif'],unit:'%',points:[['1Y',5.63],['2Y',5.83],['5Y',6.12],['10Y',6.44],['15Y',6.57],['20Y',6.67]]},
  inflation:{title:['Illustrative year-on-year CPI','Inflasi tahunan ilustratif'],unit:'%',points:[['Jun',2.05],['Jul',2.16],['Aug',2.28],['Sep',2.24],['Oct',2.38],['Nov',2.52]]},
 };
 const calendar = [
  ['2026-12-07',['Foreign exchange reserves','Cadangan devisa'],'BI'],
  ['2026-12-10',['Consumer confidence','Keyakinan konsumen'],'BI','gdp'],
  ['2026-12-15',['Trade balance','Neraca perdagangan'],'BPS'],
  ['2026-12-17',['Policy rate decision','Keputusan suku bunga'],'BI','policy'],
 ].map(([date,title,source,reportId,time])=>({date,title,source,reportId,time}));
 const watchlist = ['BBCA','TLKM','ANTM','ADRO'];
 const portfolio = ['BMRI','ASII','ICBP','UNTR'];
 const alerts = [
  {id:'sample-1',type:'ticker',value:'BBCA',enabled:true},
  {id:'sample-2',type:'recommendation',value:'BBRI',enabled:true},
 ];
 const images = {daily:'market',equity:'company',sector:'industry',economy:'economy',fixed:'economy',strategy:'market'};
 const data = {categories,sectors,companies,publications,analysts,reports,recommendations,chartData,calendar,watchlist,portfolio,alerts,images};
 if (typeof module === 'object' && module.exports) module.exports = data;
 else window.MAPSResearchData = data;
})();
