'use strict';
// Fictional fixtures for the product-display prototype. No live or external news source.
(() => {
  const rows = [
    ['001','Market','2026-11-13T12:00:00+07:00','IHSG rebounds as banking shares lead a broad recovery','Indonesian equities recover in this sample session, with large banks drawing renewed interest while trading remains selective across other sectors.',[
      'Banking shares lead a fictional recovery in the Jakarta Composite Index as investors review earnings resilience and domestic liquidity. The sample session shows participation across several large-cap names rather than a single-stock move.',
      'Trading remains selective outside the banking segment, with turnover concentrated in a handful of liquid names. The next earnings releases and changes in sector participation remain central to the session review.'
    ]],
    ['002','Company','2026-11-13T10:00:00+07:00','Indonesian bank outlines a measured digital lending expansion','A sample lender plans to expand digital services while keeping credit quality, customer verification, and funding costs central to its strategy.',[
      'A fictional Indonesian bank presents a phased approach to digital lending, beginning with existing customers and small business working-capital products. Management describes service reliability and credit monitoring as priorities.',
      'The rollout would begin with selected customer groups before broader availability. The lender also plans to improve onboarding support and review how funding costs affect the economics of each product.'
    ]],
    ['003','Economy','2026-11-13T08:00:00+07:00','Policy-rate discussion puts inflation and rupiah stability in focus','This fictional economic briefing considers the balance between domestic demand, inflation expectations, and currency stability ahead of a policy review.',[
      'Economists in this sample scenario discuss a steady policy setting while reviewing imported inflation and domestic spending. The briefing highlights how several indicators can influence the policy debate.',
      'The discussion also covers food distribution and household purchasing power. Participants expect incoming information on demand and external conditions to remain important to the wider economic outlook.'
    ]],
    ['004','Industry','2026-11-12T16:00:00+07:00','Renewable-energy projects draw interest from local investors','Sample solar and grid projects bring attention to project financing, equipment supply, and the timing of long-term power-purchase agreements.',[
      'A fictional group of renewable-energy developers prepares a series of solar projects for industrial customers in Indonesia. Financing plans emphasize phased construction and equipment availability.',
      'Developers are also working through land preparation and connection schedules. The pace of investment will depend on project readiness, customer demand, and the completion of financing arrangements.'
    ]],
    ['005','Regulation','2026-11-12T14:00:00+07:00','Disclosure workshop highlights clearer reporting for listed companies','A fictional capital-market workshop explores consistent disclosures, readable financial statements, and timely explanations of material corporate developments.',[
      'The sample workshop brings together issuers and market participants to discuss practical ways to improve the readability of public disclosures. Topics include terminology, supporting documents, and publication schedules.',
      'Participants compare concise narrative explanations with the supporting financial tables. The workshop places particular attention on explaining changes between reporting periods and keeping essential documents easy to locate.'
    ]],
    ['006','Market','2026-11-12T12:00:00+07:00','Government-bond trading turns selective across benchmark tenors','Sample bond-market activity concentrates on liquid benchmark series as investors compare duration, carry, and the shape of the yield curve.',[
      'In this fictional trading session, investors favor liquid government-bond benchmarks while maintaining different views on duration. Activity is described across short and longer maturities without reporting actual yields.',
      'Liquidity remains uneven across maturities, encouraging more selective execution. Investors in the session compare transaction depth and portfolio cash needs alongside the potential effect of changing market conditions.'
    ]],
    ['007','Company','2026-11-12T10:00:00+07:00','Retail operator prioritizes store productivity in its next expansion phase','A fictional retailer combines selective store openings with inventory planning and improvements to the customer experience in existing locations.',[
      'An illustrative retail operator plans to evaluate new locations against store productivity and local demand. Its sample business update also discusses inventory availability and operating discipline.',
      'The operator also plans to compare performance across store formats. Inventory availability and consistent customer service will inform which locations receive additional investment during the next phase.'
    ]],
    ['008','Economy','2026-11-12T08:00:00+07:00','Household spending remains central to a sample growth outlook','This demo outlook examines how purchasing power, employment, and seasonal spending can influence Indonesia’s domestic-demand narrative.',[
      'The fictional briefing describes a domestic-demand outlook supported by routine household purchases and services spending. It also considers how changes in everyday costs can affect discretionary purchases.',
      'The outlook distinguishes routine household purchases from larger discretionary decisions. Retail distribution and service-sector activity provide additional context for the discussion of domestic demand.'
    ]],
    ['009','Industry','2026-11-11T16:00:00+07:00','Data-center pipeline lifts attention to power and connectivity needs','Sample data-center developments highlight the importance of reliable electricity, network connections, and the scheduling of capacity additions.',[
      'A fictional industry review follows the planning of data-center facilities serving Indonesian businesses. Power reliability, network routes, and construction timing shape the sample project discussions.',
      'Project teams are coordinating utility requirements with equipment delivery schedules. The timing of customer commitments is expected to influence how quickly each development moves into its next construction phase.'
    ]],
    ['010','Regulation','2026-11-11T14:00:00+07:00','Investor-education session explains settlement and corporate-action timelines','A sample education program walks investors through trade settlement, entitlement dates, and the information available in issuer announcements.',[
      'The fictional education session uses simplified examples to explain why settlement and entitlement dates matter to an investor workflow. Participants compare trade records with corporate-action notices.',
      'The session also explains how investors can locate supporting notices and distinguish key dates. Worked examples follow the progression from a transaction record to the information shown in an account statement.'
    ]],
    ['011','Market','2026-11-11T12:00:00+07:00','Small-cap trading shows a wider gap between liquidity and price moves','This sample session contrasts active trading in selected smaller companies with quieter conditions elsewhere in the market.',[
      'The fictional market review notes that a large percentage move does not necessarily indicate broad participation. It contrasts turnover, bid-ask depth, and the number of actively traded shares.',
      'The session review also separates short bursts of activity from sustained trading participation. Market depth and the concentration of orders help explain why similar percentage moves can have different liquidity characteristics.'
    ]],
    ['012','Company','2026-11-11T10:00:00+07:00','Consumer-goods producer reviews packaging and distribution efficiency','A sample manufacturer explores packaging choices and distribution planning as part of a fictional operating-efficiency program.',[
      'The fictional consumer-goods producer reviews packaging specifications alongside warehouse handling and delivery routes. The sample announcement describes a gradual program rather than an immediate change in production.',
      'The review begins with a limited range of products before any wider adoption. Management plans to compare handling requirements, packaging performance, and distribution consistency throughout the pilot.'
    ]],
    ['013','Economy','2026-11-11T08:00:00+07:00','Trade outlook balances commodity demand with manufactured exports','A fictional trade briefing considers different demand patterns across commodity shipments, manufactured goods, and regional supply chains.',[
      'The sample outlook examines how changes in overseas orders may affect different Indonesian export sectors. It distinguishes shipping schedules from longer-term demand without citing a real data release.',
      'The briefing also considers how order visibility affects production planning. Businesses with different shipping schedules may experience changes in demand at different points in the same trade cycle.'
    ]],
    ['014','Industry','2026-11-10T16:00:00+07:00','Electric-vehicle supply chain puts logistics and local sourcing in focus','This sample industry story explores component availability, shipping links, and the staged development of local supplier networks.',[
      'Fictional manufacturers discuss how sourcing and logistics can influence electric-vehicle supply-chain planning. The article follows supplier readiness and production sequencing as separate considerations.',
      'Supplier discussions are continuing alongside the assessment of transport routes. Manufacturers aim to align component availability with planned production stages rather than add capacity ahead of confirmed requirements.'
    ]],
    ['015','Regulation','2026-11-10T14:00:00+07:00','Sample reporting consultation emphasizes consistent sustainability metrics','An illustrative consultation considers how companies could make sustainability disclosures easier to compare and understand.',[
      'The fictional consultation examines reporting definitions, supporting evidence, and the readability of sustainability disclosures. It highlights the distinction between company targets and measured outcomes.',
      'The discussion also examines how reporting definitions can affect comparisons across companies. Participants place emphasis on clear reporting boundaries and explanations of changes in measurement methods.'
    ]],
    ['016','Market','2026-11-10T12:00:00+07:00','Equity fund flows illustrate different approaches to sector allocation','Sample fund activity shows how portfolio managers may adjust sector weights while retaining different liquidity and concentration preferences.',[
      'A fictional market recap contrasts broad-based allocations with more selective sector positioning. It describes portfolio construction choices without identifying actual fund subscriptions or redemptions.',
      'Managers describe different responses to the same market conditions, reflecting their portfolio mandates. Liquidity requirements and concentration limits remain important considerations when adjusting existing positions.'
    ]],
    ['017','Company','2026-11-10T10:00:00+07:00','Telecommunications operator reviews network investment priorities','A sample operator focuses on network reliability, coverage quality, and disciplined capital allocation in a fictional strategy update.',[
      'The fictional telecommunications update explains how an operator might prioritize coverage improvements and customer experience. It separates planned maintenance from longer-term capacity expansion.',
      'The operator plans to assess service performance before moving to the next investment stage. Network maintenance, customer feedback, and the use of existing capacity will inform the review.'
    ]],
    ['018','Economy','2026-11-10T08:00:00+07:00','Food-price monitoring shapes a fictional inflation discussion','This demo briefing looks at distribution, weather sensitivity, and seasonal demand as possible influences on household food costs.',[
      'The sample economic discussion considers how distribution conditions can affect selected food prices. It distinguishes temporary supply disruptions from broader changes in household spending.',
      'The briefing also looks at the movement of goods between producing regions and urban markets. Seasonal purchasing patterns provide additional context for the discussion of household food costs.'
    ]],
    ['019','Industry','2026-11-09T16:00:00+07:00','Industrial estates highlight utilities and transport access for tenants','A fictional sector review explores how reliable utilities and transport links can influence industrial-location decisions.',[
      'The sample review follows industrial-estate operators as they consider tenant requirements for electricity, water, and freight access. It describes planning considerations rather than actual leasing transactions.',
      'Operators are reviewing how quickly utility connections can be prepared for incoming tenants. Access to ports and main transport corridors remains a recurring topic in early-stage location discussions.'
    ]],
    ['020','Regulation','2026-11-09T14:00:00+07:00','Digital-service education puts customer verification in the spotlight','A fictional education initiative explains clear customer onboarding, account information, and the handling of investor questions.',[
      'The sample initiative focuses on making digital-service explanations easier to understand. It discusses communication around verification steps without changing any actual account-opening procedure.',
      'The education materials use step-by-step explanations and examples of common questions. Organizers plan to review feedback before extending the materials to additional digital-service channels.'
    ]],
    ['021','Market','2026-11-09T12:00:00+07:00','Dividend-season watchlist brings cash-flow quality into view','Sample market commentary highlights how investors may compare cash generation and distribution plans when reviewing dividend-related information.',[
      'The fictional commentary examines the information that might support a dividend review, including operating cash flow and investment needs. It does not name a stock or estimate a payment.',
      'The review also distinguishes a proposed distribution from a completed payment. Company investment needs and the timing of cash generation remain part of the broader assessment of financial flexibility.'
    ]],
    ['022','Company','2026-11-09T10:00:00+07:00','Logistics provider tests a phased warehouse modernization program','A sample logistics company reviews inventory visibility, warehouse workflows, and delivery coordination in an illustrative operating update.',[
      'The fictional logistics provider begins with a limited warehouse pilot before evaluating broader adoption. Its sample update emphasizes process reliability and coordination between storage and delivery teams.',
      'The pilot includes changes to inventory visibility and coordination between warehouse teams. Management intends to evaluate service consistency before deciding whether the approach can be applied to other locations.'
    ]],
    ['023','Economy','2026-11-09T08:00:00+07:00','Infrastructure-spending scenario considers regional business activity','This sample economic outlook explores how construction schedules and local supplier demand could influence regional activity.',[
      'The fictional outlook separates announced infrastructure plans from the timing of construction work. It considers how local suppliers and transport services might participate in a sample project cycle.',
      'The briefing also looks at the timing of procurement and the use of local suppliers. These stages can influence when construction activity becomes visible in nearby business operations.'
    ]],
    ['024','Industry','2026-11-06T16:00:00+07:00','Tourism operators prepare service capacity for a sample holiday period','A fictional industry update follows staffing, transport links, and booking patterns as hospitality operators review seasonal demand.',[
      'The sample tourism review describes how operators might prepare for an approaching holiday period. It considers service quality and staffing alongside the scheduling of transport connections.',
      'Operators are reviewing service capacity alongside the availability of transport connections. Advance booking patterns and changes in customer preferences will help guide near-term operating schedules.'
    ]],
    ['025','Regulation','2026-11-06T14:00:00+07:00','Listed-company workshop reviews transparent related-party disclosures','A sample workshop focuses on readable transaction explanations and clear supporting information for investors.',[
      'The fictional workshop uses invented examples to discuss how related-party transactions can be explained consistently. It emphasizes the distinction between the purpose of a transaction and its supporting documentation.',
      'Participants also discuss how supporting explanations can clarify the commercial purpose of a transaction. The workshop emphasizes a consistent presentation of the parties involved and the information used in the review.'
    ]],
    ['026','Market','2026-11-06T12:00:00+07:00','Money-market positioning illustrates a preference for short maturities','A fictional allocation recap examines liquidity needs and short-duration instruments without reporting actual market rates.',[
      'In the sample recap, portfolio managers consider how short maturities can support near-term liquidity planning. The discussion compares instrument characteristics without identifying actual positions or fund performance.',
      'The recap also considers the timing of expected cash needs. Different instruments may serve different roles within an allocation even when their remaining maturities are relatively short.'
    ]],
    ['027','Company','2026-11-06T10:00:00+07:00','Healthcare operator plans service upgrades at existing facilities','A fictional healthcare provider reviews appointment workflows, equipment maintenance, and staff development before expanding capacity.',[
      'The sample company update prioritizes operational improvements at existing facilities. It discusses service scheduling and equipment availability as elements of a phased investment plan.',
      'The operator plans to review patient-service workflows before advancing to larger capacity projects. Staff development and the maintenance schedule for existing equipment remain part of the operating plan.'
    ]],
    ['028','Economy','2026-11-06T08:00:00+07:00','Manufacturing outlook weighs new orders and inventory planning','This sample outlook explores how businesses may balance incoming orders, stock levels, and production schedules.',[
      'The fictional manufacturing briefing considers the relationship between new orders and inventory planning. It distinguishes a sample change in production scheduling from an official measure of business activity.',
      'The outlook also considers how changes in delivery schedules can affect inventory needs. Businesses in the discussion describe different production responses depending on the visibility of future orders.'
    ]],
    ['029','Industry','2026-11-05T16:00:00+07:00','Packaging suppliers explore recycled materials for consumer products','An illustrative industry review follows material availability, quality testing, and customer requirements in packaging development.',[
      'The fictional packaging review describes a gradual testing process for alternative materials. Suppliers in the sample scenario compare performance requirements with production consistency and distribution needs.',
      'The testing phase will compare material performance across several packaging formats. Customer requirements and the consistency of available supply will influence the timing of any broader rollout.'
    ]],
    ['030','Regulation','2026-11-05T14:00:00+07:00','Market-literacy program explains how to read issuer announcements','A fictional investor-education program walks through publication dates, supporting documents, and the difference between statements and forecasts.',[
      'The sample program encourages careful reading of an issuer announcement and its attached documents. It uses invented examples to distinguish reported information from assumptions and forward-looking statements.',
      'The learning materials compare headline statements with the supporting documents published alongside them. Participants work through examples of publication dates, terminology, and changes between reporting periods.'
    ]]
  ];
  // Illustrative associations for demo filtering, not claims about the real issuers.
  const related = {'001':['BBCA','BBRI','BMRI'],'002':['BBRI'],'004':['PGEO'],'007':['AMRT','MAPI'],'008':['ICBP','INDF'],'009':['TLKM','DCII'],'012':['ICBP','UNVR'],'013':['ADRO','ANTM'],'014':['ASII','ANTM'],'016':['BBCA','TLKM','ASII'],'017':['TLKM','ISAT'],'018':['INDF','ICBP'],'019':['DMAS','SSIA'],'021':['BBCA','TLKM','UNTR'],'022':['ASSA','SMDR'],'023':['JSMR','ADHI'],'024':['GIAA'],'027':['HEAL','MIKA','SILO'],'028':['ASII','UNTR'],'029':['IPOL','AKPI']};
  window.MAPS_NEWS_ARTICLES = rows.map(([id,category,date,title,summary,body]) => ({
    id:'maps-demo-news-'+id, title, summary, body, category, date,
    source:'MAPS '+category+' Desk (Sample)',
    image:id==='030'?null:'assets/news/'+category.toLowerCase()+'.svg',
    sourceUrl:null, relatedStocks:related[id]||[]
  }));
})();
